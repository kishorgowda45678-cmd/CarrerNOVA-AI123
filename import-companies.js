
require("dotenv").config();

const fs = require("fs");
const csv = require("csv-parser");
const {
  connectDB,
  mongoose,
  Company
} = require("./db");

const FILE = "./bengaluru-companies.csv";
const BATCH_SIZE = 500;

async function importCompanies() {
  if (!fs.existsSync(FILE)) {
    throw new Error("bengaluru-companies.csv not found in project folder.");
  }

  await connectDB();

  console.log("Starting company database import...");

  let operations = [];
  let processed = 0;
  let skipped = 0;
  let inserted = 0;
  let updated = 0;

  async function saveBatch() {
    if (operations.length === 0) return;

    const result = await Company.bulkWrite(operations, {
      ordered: false
    });

    inserted += result.upsertedCount || 0;
    updated += result.modifiedCount || 0;

    operations = [];

    console.log(
      `Processed: ${processed} | Added: ${inserted} | Updated: ${updated}`
    );
  }

  const stream = fs.createReadStream(FILE).pipe(csv());

  for await (const row of stream) {
    const name = (row.CompanyName || "").trim();
    const cin = (row.CIN || "").trim();

    if (!name) {
      skipped++;
      continue;
    }

    const registrationDate =
      row.CompanyRegistrationdate_date
        ? new Date(row.CompanyRegistrationdate_date)
        : null;

    const validDate =
      registrationDate &&
      !Number.isNaN(registrationDate.getTime())
        ? registrationDate
        : null;

    const companyData = {
      name,
      normalizedName: name.toUpperCase(),
      cin,
      sector: row.CompanyIndustrialClassification || "Other",
      industry: row.CompanyIndustrialClassification || "Other",
      category: row.CompanyCategory || "",
      location: row.Registered_Office_Address || "",
      state: row.CompanyStateCode || "Karnataka",
      companyStatus: row.CompanyStatus || "Unknown",
      companyType: "Indian",
      registrationDate: validDate,
      dataSource: "MCA Company Master Data",
      verified: false
    };

    operations.push({
      updateOne: {
        filter: { name },
        update: {
          $set: companyData,
          $setOnInsert: {
            roles: [],
            website: "",
            description: ""
          }
        },
        upsert: true
      }
    });

    processed++;

    if (operations.length >= BATCH_SIZE) {
      await saveBatch();
    }
  }

  await saveBatch();

  console.log("\n================================");
  console.log("COMPANY IMPORT COMPLETED");
  console.log("================================");
  console.log("Records processed:", processed);
  console.log("New companies:", inserted);
  console.log("Updated companies:", updated);
  console.log("Skipped records:", skipped);

  const total = await Company.countDocuments();

  console.log("Total companies in MongoDB:", total);
  console.log("================================");
}

importCompanies()
  .catch(error => {
    console.error("IMPORT ERROR:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
