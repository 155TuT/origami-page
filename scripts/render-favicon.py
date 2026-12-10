"""Export the homepage crane as tab-sized icons and a full-size transparent PNG."""

from pathlib import Path

from PIL import Image


public = Path(__file__).resolve().parents[1] / "public"
with Image.open(public / "art/folds/crane/solid.png") as crane:
    side = max(crane.size)
    icon = Image.new("RGBA", (side, side))
    icon.paste(crane, ((side - crane.width) // 2, (side - crane.height) // 2))

icon.save(public / "favicon.png")
icon.save(public / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
