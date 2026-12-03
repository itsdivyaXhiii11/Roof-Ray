"""Phase 1 | Owner: Person A
Load the YAML files in config/.
"""
import os

import yaml


def load_config():
    """Return dict with keys tariffs, subsidy, costs, defaults."""
    base = os.path.join(os.path.dirname(os.path.abspath(__file__)), "config")
    cfg = {}
    for name in ["tariffs", "subsidy", "costs", "defaults"]:
        with open(os.path.join(base, name + ".yaml"), encoding="utf-8") as f:
            cfg[name] = yaml.safe_load(f)
    return cfg
