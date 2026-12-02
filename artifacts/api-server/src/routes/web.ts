import { Router, type IRouter } from "express";
import { getIO } from "../lib/socket";
import { getReading, setValue } from "../lib/waterState";

const router: IRouter = Router();

router.get("/", (_req, res) => {
  res.render("index", { reading: getReading() });
});

router.get("/water", (req, res) => {
  const rawValue = req.query["value"];
  const parsed = Number(rawValue);

  if (typeof rawValue !== "string" || rawValue.trim() === "" || Number.isNaN(parsed)) {
    res.status(400).json({ error: "Query parameter 'value' must be a number between 0 and 1023." });
    return;
  }

  const reading = setValue(parsed);

  const io = getIO();
  if (io) {
    io.emit("waterUpdate", reading);
  }

  res.json({ success: true, reading });
});

router.get("/api/reading", (_req, res) => { res.json(getReading()); });`n`nexport default router;
