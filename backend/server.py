from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import logging
import uuid
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, Depends, HTTPException, Request, Response, Query
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict


# ----- Config -----
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = 60 * 24  # 1 day for productivity app
REFRESH_TOKEN_DAYS = 7

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]


# ----- App -----
app = FastAPI(title="Task Manager Pro API")
api_router = APIRouter(prefix="/api")


# ----- Logging -----
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


# ----- Helpers -----
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_MINUTES),
        "type": "access",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_DAYS),
        "type": "refresh",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def set_auth_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    response.set_cookie(
        key="access_token", value=access_token, httponly=True, secure=True,
        samesite="none", max_age=ACCESS_TOKEN_MINUTES * 60, path="/",
    )
    response.set_cookie(
        key="refresh_token", value=refresh_token, httponly=True, secure=True,
        samesite="none", max_age=REFRESH_TOKEN_DAYS * 86400, path="/",
    )


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"id": payload["sub"]})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user.pop("password_hash", None)
        user.pop("_id", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ----- Pydantic Models -----
class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: EmailStr
    name: str
    role: str = "user"
    created_at: datetime


PriorityT = Literal["low", "medium", "high"]
StatusT = Literal["todo", "in_progress", "done"]


class TaskIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default="", max_length=2000)
    priority: PriorityT = "medium"
    status: StatusT = "todo"
    due_date: Optional[datetime] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[PriorityT] = None
    status: Optional[StatusT] = None
    due_date: Optional[datetime] = None


class TaskOut(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    title: str
    description: str = ""
    priority: PriorityT
    status: StatusT
    due_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# ----- Auth Endpoints -----
@api_router.post("/auth/register", response_model=UserOut)
async def register(payload: RegisterIn, response: Response):
    email = payload.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user_doc = {
        "id": str(uuid.uuid4()),
        "email": email,
        "name": payload.name.strip(),
        "password_hash": hash_password(payload.password),
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)

    access = create_access_token(user_doc["id"], email)
    refresh = create_refresh_token(user_doc["id"])
    set_auth_cookies(response, access, refresh)

    return UserOut(
        id=user_doc["id"], email=email, name=user_doc["name"],
        role=user_doc["role"], created_at=datetime.fromisoformat(user_doc["created_at"]),
    )


@api_router.post("/auth/login", response_model=UserOut)
async def login(payload: LoginIn, response: Response):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    access = create_access_token(user["id"], email)
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)

    return UserOut(
        id=user["id"], email=user["email"], name=user["name"],
        role=user.get("role", "user"),
        created_at=datetime.fromisoformat(user["created_at"]) if isinstance(user["created_at"], str) else user["created_at"],
    )


@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"success": True}


@api_router.get("/auth/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    created = user["created_at"]
    if isinstance(created, str):
        created = datetime.fromisoformat(created)
    return UserOut(
        id=user["id"], email=user["email"], name=user["name"],
        role=user.get("role", "user"), created_at=created,
    )


@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"id": payload["sub"]})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        access = create_access_token(user["id"], user["email"])
        response.set_cookie(
            key="access_token", value=access, httponly=True, secure=True,
            samesite="none", max_age=ACCESS_TOKEN_MINUTES * 60, path="/",
        )
        return {"success": True}
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")


# ----- Task Helpers -----
def _serialize_task(doc: dict) -> dict:
    doc = {k: v for k, v in doc.items() if k != "_id"}
    for key in ("due_date", "created_at", "updated_at"):
        v = doc.get(key)
        if isinstance(v, str):
            try:
                doc[key] = datetime.fromisoformat(v)
            except ValueError:
                pass
    return doc


# ----- Task Endpoints -----
@api_router.post("/tasks", response_model=TaskOut)
async def create_task(payload: TaskIn, user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "title": payload.title.strip(),
        "description": (payload.description or "").strip(),
        "priority": payload.priority,
        "status": payload.status,
        "due_date": payload.due_date.isoformat() if payload.due_date else None,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
    }
    await db.tasks.insert_one(doc)
    return TaskOut(**_serialize_task(doc))


@api_router.get("/tasks", response_model=List[TaskOut])
async def list_tasks(
    status: Optional[StatusT] = None,
    priority: Optional[PriorityT] = None,
    search: Optional[str] = Query(default=None),
    user: dict = Depends(get_current_user),
):
    query: dict = {"user_id": user["id"]}
    if status:
        query["status"] = status
    if priority:
        query["priority"] = priority
    if search:
        query["title"] = {"$regex": search, "$options": "i"}

    docs = await db.tasks.find(query).sort("created_at", -1).to_list(1000)
    return [TaskOut(**_serialize_task(d)) for d in docs]


@api_router.get("/tasks/stats")
async def task_stats(user: dict = Depends(get_current_user)):
    docs = await db.tasks.find({"user_id": user["id"]}).to_list(2000)
    now = datetime.now(timezone.utc)
    total = len(docs)
    todo = sum(1 for d in docs if d.get("status") == "todo")
    in_progress = sum(1 for d in docs if d.get("status") == "in_progress")
    done = sum(1 for d in docs if d.get("status") == "done")
    overdue = 0
    for d in docs:
        if d.get("status") == "done":
            continue
        dd = d.get("due_date")
        if dd:
            try:
                dt = datetime.fromisoformat(dd) if isinstance(dd, str) else dd
                if dt < now:
                    overdue += 1
            except ValueError:
                continue
    return {
        "total": total, "todo": todo, "in_progress": in_progress,
        "done": done, "overdue": overdue,
    }


@api_router.get("/tasks/{task_id}", response_model=TaskOut)
async def get_task(task_id: str, user: dict = Depends(get_current_user)):
    doc = await db.tasks.find_one({"id": task_id, "user_id": user["id"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Task not found")
    return TaskOut(**_serialize_task(doc))


@api_router.patch("/tasks/{task_id}", response_model=TaskOut)
async def update_task(task_id: str, payload: TaskUpdate, user: dict = Depends(get_current_user)):
    existing = await db.tasks.find_one({"id": task_id, "user_id": user["id"]})
    if not existing:
        raise HTTPException(status_code=404, detail="Task not found")

    update: dict = {}
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        if k == "due_date" and v is not None:
            update[k] = v.isoformat()
        else:
            update[k] = v
    update["updated_at"] = datetime.now(timezone.utc).isoformat()

    await db.tasks.update_one({"id": task_id, "user_id": user["id"]}, {"$set": update})
    doc = await db.tasks.find_one({"id": task_id, "user_id": user["id"]})
    return TaskOut(**_serialize_task(doc))


@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, user: dict = Depends(get_current_user)):
    res = await db.tasks.delete_one({"id": task_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"success": True}


@api_router.get("/")
async def root():
    return {"message": "Task Manager Pro API", "status": "ok"}


# ----- Startup -----
async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@taskmanagerpro.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@12345")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "name": "Admin",
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Seeded admin user: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}},
        )
        logger.info("Updated admin password from env")


@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.tasks.create_index([("user_id", 1), ("created_at", -1)])
    await db.tasks.create_index("id", unique=True)
    await seed_admin()


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


app.include_router(api_router)

# CORS — credentials require explicit origins (no wildcard)
_frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:3000")
_cors_origins = [_frontend_url, "http://localhost:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
