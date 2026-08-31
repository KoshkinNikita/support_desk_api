from fastapi import FastAPI
from sqlalchemy import select, text
from fastapi.middleware.cors import CORSMiddleware

from fastapi import Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import engine, get_db
from app.models import Ticket, Comment, User
from app.security import (
    create_access_token,
    get_password_hash,
    verify_password,
    get_username_from_token
)
from app.schemas import (
    UserCreate,
    UserRead,
    CommentCreate,
    CommentRead,
    TicketCreate,
    TicketStatusUpdate,
    TicketUpdate,
    TicketStatus,
    TicketRead,
    Token,
    UserLogin)

from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
)


app = FastAPI()
bearer_scheme = HTTPBearer()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(
        bearer_scheme
    ),
    db: Session = Depends(get_db),
):
    username = get_username_from_token(
        credentials.credentials
    )

    if username is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
        )

    user = db.scalar(
        select(User).where(User.username == username)
    )

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="User not found",
        )

    return user

def require_employee(
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "employee":
        raise HTTPException(
            status_code=403,
            detail="Employee access required",
        )

    return current_user

@app.get("/")
def read_root():
    return {"message": "Support Desk API is running"}

@app.get("/db-check")
def database_check():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return {"database": "connected"}

@app.post("/tickets", response_model=TicketRead)
def create_ticket(
    ticket: TicketCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_ticket = Ticket(
        title=ticket.title,
        description=ticket.description,
        user_id=current_user.id,
    )

    db.add(db_ticket)
    db.commit()
    db.refresh(db_ticket)

    return db_ticket

@app.get("/tickets", response_model=list[TicketRead])
def get_tickets(
    status: TicketStatus | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    statement = select(Ticket).order_by(Ticket.created_at.desc())

    if status is not None:
        statement = statement.where(Ticket.status == status.value)

    statement = statement.offset(skip).limit(limit)

    tickets = db.scalars(statement).all()

    return tickets

@app.get("/tickets/{ticket_id}", response_model=TicketRead)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    ticket = db.get(Ticket, ticket_id)

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found",
        )

    return ticket

@app.patch("/tickets/{ticket_id}/status", response_model=TicketRead)
def update_ticket_status(
    ticket_id: int,
    status_data: TicketStatusUpdate,
    current_employee: User = Depends(require_employee),
    db: Session = Depends(get_db),
):
    ticket = db.get(Ticket, ticket_id)

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found",
        )


    ticket.status = status_data.status
    db.commit()
    db.refresh(ticket)

    return ticket

@app.patch("/tickets/{ticket_id}", response_model=TicketRead)
def update_ticket(
    ticket_id: int,
    ticket_data: TicketUpdate,
    db: Session = Depends(get_db),
):
    current_user: User = Depends(get_current_user),
    ticket = db.get(Ticket, ticket_id)

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found",
        )

    if ticket.user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only edit your own tickets",
        )

    update_data = ticket_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(ticket, field, value)

    db.commit()
    db.refresh(ticket)

    return ticket

@app.delete("/tickets/{ticket_id}")
def delete_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.get(Ticket, ticket_id)

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found",
        )

    if ticket.user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only delete your own tickets",
        )

    db.delete(ticket)
    db.commit()

    return {"message": "Ticket deleted"}

@app.post(
    "/tickets/{ticket_id}/comments",
    response_model=CommentRead,
)
def create_comment(
    ticket_id: int,
    comment_data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.get(Ticket, ticket_id)

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found",
        )

    comment = Comment(
        ticket_id=ticket_id,
        user_id=current_user.id,
        text=comment_data.text,
    )

    db.add(comment)
    db.commit()
    db.refresh(comment)

    return comment

@app.get(
    "/tickets/{ticket_id}/comments",
    response_model=list[CommentRead],
)
def get_ticket_comments(
    ticket_id: int,
    db: Session = Depends(get_db),
):
    ticket = db.get(Ticket, ticket_id)

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found",
        )

    statement = (
        select(Comment)
        .where(Comment.ticket_id == ticket_id)
        .order_by(Comment.created_at.asc())
    )

    comments = db.scalars(statement).all()

    return comments

@app.post(
    "/users/register",
    response_model=UserRead,
    status_code=201,
)
def register_user(
    user_data: UserCreate,
    db: Session = Depends(get_db),
):
    existing_user = db.scalar(
        select(User).where(User.username == user_data.username)
    )

    if existing_user is not None:
        raise HTTPException(
            status_code=409,
            detail="Username already exists",
        )

    user = User(
        username=user_data.username,
        password_hash=get_password_hash(user_data.password),
        role="client",
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user

@app.post("/users/login", response_model=Token)
def login_user(
    user_data: UserLogin,
    db: Session = Depends(get_db),
):
    user = db.scalar(
        select(User).where(User.username == user_data.username)
    )

    if user is None or not verify_password(
        user_data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        {"sub": user.username}
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
    }

@app.get("/users/me", response_model=UserRead)
def read_current_user(
    current_user: User = Depends(get_current_user),
):
    return current_user