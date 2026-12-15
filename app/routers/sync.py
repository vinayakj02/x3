from fastapi import APIRouter, Depends
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.auth import AuthUser, get_current_user
from app.db import get_db
from app.db_models import SessionRecord, Solve
from app.models import SyncIn, SyncOut
from app.routers.sessions import to_session_out
from app.routers.solves import to_out

router = APIRouter(prefix="/api/sync", tags=["sync"])


def _chunks(values: set[str], size: int = 500):
    items = list(values)
    for start in range(0, len(items), size):
        yield items[start : start + size]


def _state(db: Session, user_id: int) -> dict:
    sessions = db.execute(
        select(SessionRecord, func.count(Solve.id).label("solve_count"))
        .outerjoin(Solve, Solve.session_id == SessionRecord.id)
        .where(SessionRecord.user_id == user_id)
        .group_by(SessionRecord.id)
        .order_by(SessionRecord.id)
    ).all()
    solves = db.execute(
        select(Solve, SessionRecord.client_id)
        .join(SessionRecord, SessionRecord.id == Solve.session_id)
        .where(SessionRecord.user_id == user_id)
        .order_by(Solve.id)
    ).all()
    return {
        "sessions": [to_session_out(row, count) for row, count in sessions],
        "solves": [
            to_out(row, session_client_id=session_cid or "")
            for row, session_cid in solves
        ],
    }


@router.get("", response_model=SyncOut)
def get_sync_state(
    db: Session = Depends(get_db),
    user: AuthUser = Depends(get_current_user),
) -> dict:
    """Fetch the complete account state in one request for initial client hydration."""
    return _state(db, user["id"])


@router.post("", response_model=SyncOut)
def sync(
    payload: SyncIn,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(get_current_user),
) -> dict:
    uid = user["id"]
    session_scope = select(SessionRecord.id).where(SessionRecord.user_id == uid)

    # Apply tombstones in batches so sync cost does not grow with one SQL round trip
    # per local session or solve.
    if payload.deleted_sessions:
        for ids in _chunks(set(payload.deleted_sessions)):
            db.execute(
                delete(SessionRecord).where(
                    SessionRecord.user_id == uid,
                    SessionRecord.client_id.in_(ids),
                )
            )

    session_rows = db.execute(
        select(SessionRecord).where(SessionRecord.user_id == uid)
    ).scalars().all()
    session_by_client = {row.client_id: row for row in session_rows if row.client_id}
    for item in payload.sessions:
        row = session_by_client.get(item.client_id)
        if row is None:
            row = SessionRecord(
                name=item.name,
                event=item.event,
                user_id=uid,
                client_id=item.client_id,
                created_at=item.created_at or None,
            )
            db.add(row)
            session_by_client[item.client_id] = row
        else:
            row.name = item.name
            row.event = item.event

    if payload.deleted_solves:
        for ids in _chunks(set(payload.deleted_solves)):
            db.execute(
                delete(Solve).where(
                    Solve.client_id.in_(ids),
                    Solve.session_id.in_(session_scope),
                )
            )

    # Flush new sessions once, then resolve the client IDs with one query.
    db.flush()
    session_ids = {
        client_id: row.id
        for client_id, row in session_by_client.items()
        if row.id is not None
    }

    incoming_ids = {item.client_id for item in payload.solves}
    owned_solves = {}
    for ids in _chunks(incoming_ids):
        owned_solves.update(
            {
                row.client_id: row
                for row in db.execute(
                    select(Solve).where(
                        Solve.client_id.in_(ids),
                        Solve.session_id.in_(session_scope),
                    )
                ).scalars()
            }
        )
    existing_ids = set(owned_solves)
    foreign_ids = set()
    for ids in _chunks(incoming_ids - existing_ids):
        foreign_ids.update(
            db.execute(select(Solve.client_id).where(Solve.client_id.in_(ids))).scalars()
        )

    seen = set()
    for item in payload.solves:
        if item.client_id in seen:
            continue
        seen.add(item.client_id)
        session_id = session_ids.get(item.session_client_id)
        if session_id is None:
            continue
        row = owned_solves.get(item.client_id)
        if row is not None:
            row.session_id = session_id
            row.session_client_id = item.session_client_id
            row.scramble = item.scramble
            row.time_ms = item.time_ms
            row.penalty = item.penalty
            row.solved_at = item.solved_at or row.solved_at
        elif item.client_id not in foreign_ids:
            db.add(
                Solve(
                    session_id=session_id,
                    session_client_id=item.session_client_id,
                    client_id=item.client_id,
                    scramble=item.scramble,
                    time_ms=item.time_ms,
                    penalty=item.penalty,
                    solved_at=item.solved_at or None,
                )
            )

    db.commit()

    return _state(db, uid)
