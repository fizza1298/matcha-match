import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CAFES = json.loads((ROOT / "src" / "data" / "sydneyCafes.json").read_text(encoding="utf-8"))
IMAGE_DIR = ROOT / "src" / "assets" / "matcha_images"
IMAGE_IDS = {cafe["imageId"] for cafe in CAFES}
