import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.append(str(ROOT))

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from engine.live_data import geocode
from api import features as feat
from api import service as svc
from api.chatbot.main import router as chatbot_router
from api.chatbot.kb.india_discom_data import get_discom_for_state, search_discom, list_all_states

app = FastAPI(title="Roof-Ray API")

# Mount chatbot routes under /api/chatbot
app.include_router(chatbot_router)
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])


class SPAStaticFiles(StaticFiles):
    """Serve the built React app, falling back to index.html for client routes."""

    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as exc:
            if exc.status_code != 404:
                raise
            return await super().get_response("index.html", scope)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/places")
def places(q: str):
    return geocode(q)


@app.post("/api/estimate")
def estimate(inp: svc.Inputs):
    return svc.clean(svc.estimate(inp))


@app.post("/api/montecarlo")
def montecarlo(inp: svc.Inputs):
    gen, _ = svc.generation(inp)
    return svc.clean(svc.montecarlo(inp, gen / inp.kw))


@app.post("/api/validation")
def validation(inp: svc.Inputs):
    gen, tilt = svc.generation(inp)
    try:
        return svc.clean(svc.validation(inp, gen / inp.kw, tilt))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"PVGIS cross-check unavailable: {e}")


@app.post("/api/report")
def report(inp: svc.Inputs):
    est = svc.estimate(inp)
    mc = svc.montecarlo(inp, np.array(est["g1_per_kw"]))
    pdf = svc.build_pdf(inp, est, mc["rows"])
    return Response(pdf, media_type="application/pdf",
                    headers={"Content-Disposition": "attachment; filename=roofray_report.pdf"})


@app.post("/api/ranges")
def ranges(inp: feat.RangeRequest):
    return svc.clean(feat.ranges(inp))


@app.post("/api/sensitivity")
def sensitivity(inp: feat.SensitivityRequest):
    return svc.clean(feat.sensitivity(inp))


@app.post("/api/shading")
def shading(inp: svc.Inputs):
    return svc.clean(feat.shading(inp))


@app.post("/api/battery")
def battery(inp: feat.BatteryRequest):
    return svc.clean(feat.battery(inp))


@app.post("/api/quotes")
def quotes(inp: feat.QuoteRequest):
    return svc.clean(feat.quotes(inp))


@app.post("/api/commercial")
def commercial(inp: feat.CommercialRequest):
    return svc.clean(feat.commercial(inp))


@app.post("/api/sharing")
def sharing(inp: feat.SharingRequest):
    return svc.clean(feat.sharing(inp))


@app.post("/api/summary")
def summary(inp: feat.SummaryRequest):
    return svc.clean(feat.summary(inp))


# ---------------------------------------------------------------------------
# DISCOM / utility directory endpoints
# ---------------------------------------------------------------------------

@app.get("/api/discom/state/{state_name}")
def discom_by_state(state_name: str):
    """Look up DISCOM(s) for a given Indian state or Union Territory."""
    from api.chatbot.kb.india_discom_data import get_discom_for_state
    result = get_discom_for_state(state_name)
    if result is None:
        raise HTTPException(status_code=404, detail=f"State '{state_name}' not found.")
    return result


@app.get("/api/discom/search")
def discom_search(q: str = ""):
    """Search states or DISCOM codes by keyword."""
    from api.chatbot.kb.india_discom_data import list_all_states, search_discom
    if not q.strip():
        return {"states": list_all_states()}
    return {"results": search_discom(q)}


@app.get("/api/discom/states")
def discom_states():
    """List all states/UTs in the DISCOM directory."""
    from api.chatbot.kb.india_discom_data import list_all_states
    return {"states": list_all_states()}


dist = Path(os.getenv("WEB_DIST", ROOT / "web" / "dist"))
if dist.is_dir():
    # Mounted last so /api/* and /docs keep priority over the SPA.
    app.mount("/", SPAStaticFiles(directory=dist, html=True), name="web")
else:
    @app.get("/")
    def root():
        return {
            "message": "Roof-Ray API is running, but the frontend has not been built.",
            "build": "cd web && npm ci && npm run build",
            "docs": "/docs",
        }
