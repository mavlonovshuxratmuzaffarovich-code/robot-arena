from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class MatchIn(BaseModel):
    at: datetime
    red: str = Field(max_length=60)
    yellow: str = Field(max_length=60)
    red_score: int = Field(ge=0, le=10)
    yellow_score: int = Field(ge=0, le=10)
    winner: Literal[0, 1]
    reason: Literal["time", "special", "foul", "technical"]


class Match(MatchIn):
    id: int


class Room(BaseModel):
    code: str
    host_token: str


class Info(BaseModel):
    lan_ip: str | None
