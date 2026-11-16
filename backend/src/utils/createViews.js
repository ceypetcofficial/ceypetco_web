const mysql = require("mysql2/promise");
const { getDatabaseConfig } = require("../config/env");

const schema = {
  "ActivityLog": ["userId", "userName", "userEmail", "userRole", "action", "method", "path", "target", "summary", "result", "statusCode", "ipAddress", "userAgent", "occurredAt"],
  "AnnualReport": ["year", "url", "status"],
  "Brochure": ["title", "description", "year", "url", "order", "status"],
  "AviationPrice": ["customer", "location", "price", "effectiveDate", "status"],
  "Career": ["title", "reference", "department", "location", "type", "description", "responsibilities", "requirements", "salary", "order", "document", "documentName", "downloadButtonText", "documents", "applicationDeadline", "publishedDate", "status"],
  "ContactMessage": ["status", "name", "email", "subject", "message"],
  "Division": ["slug", "title", "subtitle", "order", "kicker", "heading", "image", "detailTitle", "status"],
  "FuelPrice": ["effectiveDate", "effectiveTime", "product", "price", "status", "type", "unit", "category"],
  "FuelStation": ["dealerNo", "address", "dealerName", "district", "status"],
  "HistoricalPrice": ["seedId", "dateLabel", "kind", "note", "sortKey", "sourceIndex", "status", "year"],
  "HomeService": ["title", "description", "icon", "link", "order", "status"],
  "ManagementContact": ["group", "name", "role", "phone", "email", "order", "status"],
  "ManagementTeamMember": ["name", "role", "photo", "profilePhoto", "order", "status", "description"],
  "MobileApp": ["title", "description", "platform", "appIcon", "downloadUrl", "storeUrl", "order", "featured", "status"],
  "News": ["title", "summary", "content", "featuredImage", "category", "publishedDate", "author", "status", "slug"],
  "Notice": ["title", "slug", "summary", "content", "category", "publishedDate", "status", "document"],
  "PageContent": ["name", "path", "status", "seoTitle", "seoDescription"],
  "Project": ["title", "slug", "summary", "content", "featuredImage", "category", "location", "statusLabel", "startDate", "status"],
  "ProductSpecification": ["title", "description", "url", "status"],
  "RegionalOffice": ["region", "district", "email", "manager", "name", "openingHours", "phone", "status"],
  "Service": ["title", "category", "text", "image", "link", "order", "status"],
  "SupplierResource": ["title", "url", "order", "status"],
  "SupplierSection": ["eyebrow", "title", "description"],
  "Tender": ["title", "reference", "summary", "category", "division", "priority", "publishedDate", "closingDate", "status"],
  "TenderDownload": ["tenderId", "tenderTitle", "tenderReference", "email", "mobileNumber", "downloadedAt"],
  "User": ["name", "email", "role", "status", "lastLogin"]
};

const createViews = async () => {
  const pool = await mysql.createPool(getDatabaseConfig());

  console.log("Generating MySQL Views...");

  for (const [modelName, fields] of Object.entries(schema)) {
    let viewName = `${modelName}s`; // pluralize
    if (modelName === "News") viewName = "News";
    
    let selectCols = `Id, CreatedAt, UpdatedAt`;
    
    for (const field of fields) {
      selectCols += `, JSON_UNQUOTE(JSON_EXTRACT(Data, '$.${field}')) AS \`${field}\``;
    }

    const sql = `
      CREATE OR REPLACE VIEW ${viewName} AS 
      SELECT ${selectCols} 
      FROM WebsiteDocuments 
      WHERE ModelName = '${modelName}';
    `;
    
    try {
      await pool.query(sql);
      console.log(`✅ Created view: ${viewName}`);
    } catch (err) {
      console.error("Failed to create database view", { viewName, error: err.message });
    }
  }

  console.log("View generation complete!");
  process.exit(0);
};

createViews();
