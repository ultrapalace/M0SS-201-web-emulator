"""Extract parameter bounds and panel mappings from the firmware UI table."""
import json
from pathlib import Path
import re

source = Path("vendor/firmware/dsp/interface.c").read_text()
params = {}
for entry in re.findall(r"\{\.type=PARAM_.*?\}", source):
    fields = dict(re.findall(r"\.(\w+)\s*=\s*([^,}]+)", entry))
    name = fields["p"].removeprefix("&all_sigs_raw.").replace(" ", "")
    cc = max(0, int(fields["cc"]))
    params[cc] = {
        "name": name,
        "type": fields["type"].removeprefix("PARAM_"),
        "button": int(fields["btn"]),
        "min": float(fields["min"]),
        "max": float(fields["max"]),
        "numeric": fields["numeric"].strip() == "true",
    }
assert len(params) == 67
Path("dist/params.json").write_text(json.dumps(params, indent=2) + "\n")
