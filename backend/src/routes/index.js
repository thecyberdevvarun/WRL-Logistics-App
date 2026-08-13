import { Router } from "express";
import fgUnloadingRoutes from "./FGUnloading.route.js";

const router = Router();

router.use("/fg-unloading", fgUnloadingRoutes);

export default router;
