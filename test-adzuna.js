
require("dotenv").config();

async function testAdzuna() {
    const appId = process.env.ADZUNA_APP_ID;
    const appKey = process.env.ADZUNA_APP_KEY;

    if (!appId || !appKey) {
        console.log("ERROR: Adzuna App ID or App Key missing in .env");
        return;
    }

    const url = new URL(
        "https://api.adzuna.com/v1/api/jobs/in/search/1"
    );

    url.searchParams.set("app_id", appId);
    url.searchParams.set("app_key", appKey);
    url.searchParams.set("results_per_page", "5");
    url.searchParams.set("what", "software developer");
    url.searchParams.set("content-type", "application/json");

    try {
        const response = await fetch(url);

        if (!response.ok) {
            console.log("Adzuna API error:", response.status);
            console.log(await response.text());
            return;
        }

        const data = await response.json();

        console.log("\nADZUNA API CONNECTED SUCCESSFULLY");
        console.log("Total vacancies:", data.count);
        console.log("\nLIVE JOB RESULTS:\n");

        for (const job of data.results || []) {
            console.log("Job:", job.title);
            console.log("Company:", job.company?.display_name);
            console.log("Location:", job.location?.display_name);
            console.log("Apply:", job.redirect_url);
            console.log("-------------------------");
        }
    } catch (error) {
        console.log("Connection failed:", error.message);
    }
}

testAdzuna();
