import { Router } from "express";
import {
  scanFGUnloading,
  listDispatchUnloading,
  findBySerial,
} from "../controllers/FGUnloading.controller.js";

const router = Router();

router.post("/scan", scanFGUnloading);
router.get("/", listDispatchUnloading);
router.get("/:serial", findBySerial);

export default router;
