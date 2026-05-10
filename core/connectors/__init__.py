from __future__ import annotations

from .base import (
    BaseConnector,
    ConnectorError,
    PermanentError,
    PointSpec,
    Quality,
    Reading,
    TransientError,
)
from .registry import available_protocols, build, register

# Import side-effects: register all built-in plugins.
from . import bacnet_plugin  # noqa: F401
from . import modbus_plugin  # noqa: F401
from . import snmp_plugin    # noqa: F401

__all__ = [
    "BaseConnector",
    "ConnectorError",
    "PermanentError",
    "PointSpec",
    "Quality",
    "Reading",
    "TransientError",
    "available_protocols",
    "build",
    "register",
]
