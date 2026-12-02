const RtiPage = require("../models/RtiPage");

const KEY = "right-to-information";
const ADDRESS = {
  address: "No. 609, Dr. Danister De Silva Mawatha, Colombo 09",
  addressSi: "අංක. 609, දොස්තර ඩැනිස්ටර් ද සිල්වා මාවත, කොළඹ 09",
  addressTa: "இல.609, கலாநிதி டெனிஸ்டர் த சில்வா மாவத்தை, கொழும்பு - 09",
};

const defaults = {
  heroLabel: "PUBLIC INFORMATION · RTI",
  heroTitle: "Right to Information",
  heroIntro:
    "Contact the officers appointed by Ceylon Petroleum Corporation under the Right to Information Act, No. 12 of 2016 to support official information requests",
  sectionLabel: "RIGHT TO INFORMATION",
  sectionTitle: "Designated and Information Officers",
  sectionIntro:
    "Official points of contact for Right to Information requests addressed to Ceylon Petroleum Corporation",
  titleSi: "තොරතුරු දැනගැනීමේ අයිතිවාසිකම",
  titleTa: "தகவல் அறியும் உரிமை",
  guidanceTitle: "Submit RTI requests to the Information Officer",
  guidanceText:
    "Requests for information should be addressed to the Information Officer. Appeals against a decision of the Information Officer may be made to the Designated Officer. For general CPC enquiries, please use the main contact directory.",
  sectionLabelSi: "තොරතුරු දැනගැනීමේ අයිතිවාසිකම",
  sectionLabelTa: "தகவல் அறியும் உரிமை",
  sectionTitleSi: "නම් කළ නිලධාරී සහ තොරතුරු නිලධාරී",
  sectionTitleTa: "குறித்தளிக்கப்பட்ட அலுவலர் மற்றும் தகவல் அதிகாரி",
  sectionIntroSi: "ලංකා ඛනිජ තෙල් නීතිගත සංස්ථාව වෙත යොමු කරන තොරතුරු දැනගැනීමේ අයිතිවාසිකම් ඉල්ලීම් සඳහා නිල සම්බන්ධතා",
  sectionIntroTa: "இலங்கை பெற்றோலியக் கூட்டுத்தாபனத்திற்கு அனுப்பப்படும் தகவல் அறியும் உரிமைக் கோரிக்கைகளுக்கான உத்தியோகபூர்வ தொடர்புகள்",
  guidanceTitleSi: "තොරතුරු ඉල්ලීම් තොරතුරු නිලධාරී වෙත යොමු කරන්න",
  guidanceTitleTa: "தகவல் கோரிக்கைகளை தகவல் அதிகாரியிடம் சமர்ப்பிக்கவும்",
  guidanceTextSi: "තොරතුරු සඳහා වන ඉල්ලීම් තොරතුරු නිලධාරී වෙත යොමු කළ යුතුය. තොරතුරු නිලධාරීගේ තීරණයකට එරෙහි අභියාචනා නම් කළ නිලධාරී වෙත ඉදිරිපත් කළ හැකිය. සාමාන්‍ය විමසීම් සඳහා ප්‍රධාන සම්බන්ධතා නාමාවලිය භාවිත කරන්න.",
  guidanceTextTa: "தகவல் கோரிக்கைகள் தகவல் அதிகாரிக்கு அனுப்பப்பட வேண்டும். தகவல் அதிகாரியின் தீர்மானத்திற்கு எதிரான மேன்முறையீடுகளை குறித்தளிக்கப்பட்ட அலுவலரிடம் சமர்ப்பிக்கலாம். பொது விசாரணைகளுக்கு பிரதான தொடர்பு அடைவைப் பயன்படுத்தவும்.",
  officers: [
    {
      role: "Designated Officer",
      roleSi: "නම් කළ නිලධාරී",
      roleTa: "குறித்தளிக்கப்பட்ட அலுவலர்",
      name: "Mr. K.W. Samantha Pushpalal",
      nameSi: "කේ.ඩබ්. සමන්ත පුෂ්පලාල් මහතා",
      nameTa: "திரு. கே.டப். சமந்த புஷ்பலால்",
      designation: "Deputy General Manager (HR & Admin)",
      designationSi: "නියෝජ්‍ය සාමාන්‍යාධිකාරි (මානව සම්පත් හා පාලන)",
      designationTa: "பிரதி பொது முகாமையாளர் (ஆளணி மற்றும் நிர்வாகம்)",
      ...ADDRESS,
      phones: ["+94 11 2106758", "+94 77 3856981"],
      emails: ["dgm.hr@ceypetco.gov.lk"],
    },
    {
      role: "Information Officer",
      roleSi: "තොරතුරු නිලධාරී",
      roleTa: "தகவல் அதிகாரி",
      name: "Ms. R.M.Y.S. Rajakaruna",
      nameSi: "ආර්.එම්.වයි.එස්. රාජකරුණා මහත්මිය",
      nameTa: "திருமதி. ஆர்.எம்.வய்.எஸ். ராஜகருணா",
      designation: "Legal Officer",
      designationSi: "නීති නිලධාරී",
      designationTa: "சட்ட அதிகாரி",
      ...ADDRESS,
      phones: ["+94 11 7296353", "+94 11 7296270"],
      emails: ["infor.officer@ceypetco.gov.lk"],
    },
  ],
};

const textFields = Object.keys(defaults).filter((key) => key !== "officers");
const officerTextFields = Object.keys(defaults.officers[0]).filter((key) => !["phones", "emails"].includes(key));
const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
const PHONE_RE = /^[+\d][\d\s()\-./]{3,30}$/;

const clean = (value, max = 600) => String(value ?? "").trim().slice(0, max);
const list = (value) => (Array.isArray(value) ? value : String(value ?? "").split(/[\n,;]/))
  .map((item) => clean(item, 120))
  .filter(Boolean)
  .slice(0, 6);

const badRequest = (message) => Object.assign(new Error(message), { statusCode: 400 });

const normaliseOfficer = (input = {}, index) => {
  const officer = Object.fromEntries(officerTextFields.map((field) => [field, clean(input[field])]));
  officer.phones = list(input.phones);
  officer.emails = list(input.emails).map((email) => email.toLowerCase());
  if (!officer.role || !officer.name) throw badRequest(`Officer ${index + 1}: role and name are required`);
  const badEmail = officer.emails.find((email) => !EMAIL_RE.test(email));
  if (badEmail) throw badRequest(`Officer ${index + 1}: "${badEmail}" is not a valid email address`);
  const badPhone = officer.phones.find((phone) => !PHONE_RE.test(phone));
  if (badPhone) throw badRequest(`Officer ${index + 1}: "${badPhone}" is not a valid telephone number`);
  return officer;
};

const toPublic = (page) => {
  const data = { ...defaults };
  if (page) {
    textFields.forEach((field) => { if (typeof page[field] === "string") data[field] = page[field]; });
    if (Array.isArray(page.officers)) data.officers = page.officers;
    data.updatedAt = page.updatedAt;
  }
  return data;
};

const get = async (req, res, next) => {
  try {
    const page = await RtiPage.findOne({ key: KEY }).lean();
    res.json({ success: true, data: toPublic(page) });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const body = req.body || {};
    const data = Object.fromEntries(textFields.filter((field) => Object.hasOwn(body, field)).map((field) => [field, clean(body[field], 1200)]));
    if (Object.hasOwn(body, "officers")) {
      if (!Array.isArray(body.officers) || body.officers.length > 20) throw badRequest("Officers must be a list of up to 20 entries");
      data.officers = body.officers.map(normaliseOfficer);
    }
    const page = await RtiPage.findOneAndUpdate({ key: KEY }, { $set: data }, { new: true, upsert: true });
    res.json({ success: true, data: toPublic(page.toObject ? page.toObject() : page) });
  } catch (error) {
    if (error.statusCode === 400) return res.status(400).json({ success: false, message: error.message });
    next(error);
  }
};

module.exports = { get, update, defaults };
