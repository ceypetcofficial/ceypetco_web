const TenderDownload = require("../models/sqlModel")("TenderDownload");
const Tender = require("../models/sqlModel")("Tender");

exports.create = async (req, res, next) => {
  try {
    const tenderId = typeof req.body?.tenderId === "string" ? req.body.tenderId.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const mobileNumber = typeof req.body?.mobileNumber === "string" ? req.body.mobileNumber.trim() : "";

    if (!tenderId || !email || !mobileNumber) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(tenderId)) {
      return res.status(400).json({ success: false, message: "Invalid tender ID" });
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: "Please provide a valid email address" });
    }
    if (mobileNumber.length > 30 || !/^\+?[0-9][0-9 ()-]{6,28}[0-9]$/.test(mobileNumber)) {
      return res.status(400).json({ success: false, message: "Please provide a valid mobile number" });
    }

    // Verify tender exists
    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({ success: false, message: "Tender not found" });
    }

    const downloadRecord = await TenderDownload.create({
      tenderId,
      tenderTitle: tender.title,
      tenderReference: tender.reference || "N/A",
      email,
      mobileNumber,
      downloadedAt: new Date()
    });

    res.status(201).json({
      success: true,
      data: downloadRecord
    });
  } catch (err) {
    next(err);
  }
};

exports.getAll = async (req, res, next) => {
  try {
    const [records, tenders] = await Promise.all([
      TenderDownload.find().sort("-createdAt"),
      Tender.find(),
    ]);

    const tenderMap = new Map(
      tenders.map((tender) => [String(tender._id).toLowerCase(), tender])
    );

    const enrichedRecords = records.map((record) => {
      const plain = typeof record.toObject === "function" ? record.toObject() : { ...record };
      const matchedTender = plain.tenderId
        ? tenderMap.get(String(plain.tenderId).toLowerCase())
        : null;

      const resolvedReference =
        matchedTender?.reference?.trim() ||
        (plain.tenderReference && plain.tenderReference !== "N/A" ? plain.tenderReference : "N/A");

      return {
        ...plain,
        tenderTitle: matchedTender?.title || plain.tenderTitle || "N/A",
        tenderReference: resolvedReference,
        tenderDivision: matchedTender?.division || "",
        tenderCategory: matchedTender?.category || "",
        tenderStatus: matchedTender?.status || "",
        tenderClosingDate: matchedTender?.closingDate || null,
        downloadedAt: plain.downloadedAt || plain.createdAt,
      };
    });

    const tenderNumber = typeof req.query?.tenderNumber === "string"
      ? req.query.tenderNumber.trim().toLowerCase()
      : "";
    const search = typeof req.query?.search === "string"
      ? req.query.search.trim().toLowerCase()
      : "";
    const fromDate = typeof req.query?.from === "string" && req.query.from.trim()
      ? new Date(`${req.query.from.trim()}T00:00:00.000Z`)
      : null;
    const toDate = typeof req.query?.to === "string" && req.query.to.trim()
      ? new Date(`${req.query.to.trim()}T23:59:59.999Z`)
      : null;

    const filtered = enrichedRecords.filter((item) => {
      if (tenderNumber) {
        const ref = String(item.tenderReference || "").toLowerCase();
        if (!ref.includes(tenderNumber)) return false;
      }

      if (search) {
        const haystack = [
          item.tenderReference,
          item.tenderTitle,
          item.tenderDivision,
          item.email,
          item.mobileNumber,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }

      const itemDate = new Date(item.downloadedAt || item.createdAt);
      if (fromDate && !Number.isNaN(fromDate.getTime()) && itemDate < fromDate) {
        return false;
      }
      if (toDate && !Number.isNaN(toDate.getTime()) && itemDate > toDate) {
        return false;
      }

      return true;
    });

    const uniqueEmails = new Set(
      filtered.map((item) => String(item.email || "").trim().toLowerCase()).filter(Boolean)
    );
    const uniqueTenders = new Set(
      filtered
        .map((item) => String(item.tenderReference || item.tenderId || "").trim().toLowerCase())
        .filter(Boolean)
    );

    res.status(200).json({
      success: true,
      data: filtered,
      summary: {
        totalDownloads: filtered.length,
        uniqueDownloaders: uniqueEmails.size,
        uniqueTenders: uniqueTenders.size,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const record = await TenderDownload.findByIdAndDelete(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: "Record not found" });
    }
    res.json({ success: true, data: {} });
  } catch (err) {
    next(err);
  }
};
