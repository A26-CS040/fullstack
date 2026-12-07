import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { query } from "./db.js";
import { rutAuth } from "./routes/auth.js";
import { rutPengaturan } from "./routes/pengaturan.js";
import { rutStok } from "./routes/stok.js";
import { rutTransaksi } from "./routes/transaksi.js";
import { rutRekap } from "./routes/rekap.js";
import { rutLog } from "./routes/log.js";
import { rutCekFisik } from "./routes/cekFisik.js";
import { rutAnalitik } from "./routes/analitik.js";
import { rutDashboard } from "./routes/dashboard.js";
import { rutDemo } from "./routes/demo.js";
import { tidakDitemukan, penangkapError } from "./middleware/error.js";
import { wajibLogin } from "./middleware/auth.js";
import { folderFoto } from "./utils/unggah.js";

export const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: "100kb" }));

// Cek server dan database hidup
app.get("/api/kesehatan", async (req, res) => {
  await query("SELECT 1");
  res.json({ status: "ok", waktu: new Date().toISOString() });
});

app.use("/api/auth", rutAuth);
app.use(
  "/api/foto",
  wajibLogin,
  express.static(folderFoto, {
    fallthrough: false,
    index: false,
    dotfiles: "deny",
  }),
);
app.use("/api/pengaturan", rutPengaturan);
app.use("/api/stok", rutStok);
app.use("/api/transaksi", rutTransaksi);
app.use("/api/rekap", rutRekap);
app.use("/api/log", rutLog);
app.use("/api/cek-fisik", rutCekFisik);
app.use("/api/analitik", rutAnalitik);
app.use("/api/dashboard", rutDashboard);
app.use("/api/demo", rutDemo);

app.use(tidakDitemukan);
app.use(penangkapError);
