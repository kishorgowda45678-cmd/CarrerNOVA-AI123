
require("dotenv").config();

const { connectDB, Company } = require("./db");

const companies = [
  {
    name: "Tata Consultancy Services (TCS)",
    sector: "IT Services",
    industry: "Information Technology",
    location: "Mumbai, India",
    website: "https://www.tcs.com",
    description: "Global IT services, consulting and business solutions company.",
    roles: [
      "Software Engineer",
      "Java Developer",
      "Full Stack Developer",
      "System Engineer",
      "Cloud Engineer",
      "Cybersecurity Engineer",
      "Network Engineer",
      "QA Engineer"
    ]
  },
  {
    name: "Infosys",
    sector: "IT Services",
    industry: "Information Technology",
    location: "Bengaluru, India",
    website: "https://www.infosys.com",
    description: "Global digital services and technology consulting company.",
    roles: [
      "Systems Engineer",
      "Java Developer",
      "Python Developer",
      "Full Stack Developer",
      "Cloud Engineer",
      "SAP Consultant",
      "QA Engineer",
      "Application Developer"
    ]
  },
  {
    name: "Wipro",
    sector: "IT Services",
    industry: "Information Technology",
    location: "Bengaluru, India",
    website: "https://www.wipro.com",
    description: "Technology services and consulting company.",
    roles: [
      "Project Engineer",
      "Software Developer",
      "Java Developer",
      "Python Developer",
      "Cloud Developer",
      "DevOps Engineer",
      "Network Engineer",
      "Technical Support Engineer"
    ]
  },
  {
    name: "HCLTech",
    sector: "IT Services",
    industry: "Information Technology",
    location: "Noida, India",
    website: "https://www.hcltech.com",
    description: "Technology and engineering services provider.",
    roles: [
      "Software Engineer",
      "Graduate Engineer Trainee",
      "Java Developer",
      "Cloud Engineer",
      "Cybersecurity Engineer",
      "Network Administrator",
      "Technical Lead",
      "QA Engineer"
    ]
  },
  {
    name: "Tech Mahindra",
    sector: "IT Services",
    industry: "Information Technology",
    location: "Pune, India",
    website: "https://www.techmahindra.com",
    description: "Digital transformation, IT and business process services company.",
    roles: [
      "Software Developer",
      "Associate Software Engineer",
      "Java Developer",
      "Python Developer",
      "Network Engineer",
      "Cloud Engineer",
      "Telecom Engineer",
      "QA Engineer"
    ]
  },
  {
    name: "Accenture",
    sector: "IT Consulting",
    industry: "Technology Consulting",
    location: "Bengaluru, India",
    website: "https://www.accenture.com",
    description: "Global technology, consulting and professional services company.",
    roles: [
      "Application Developer",
      "Java Developer",
      "Full Stack Engineer",
      "Cloud Consultant",
      "DevOps Engineer",
      "Cybersecurity Analyst",
      "SAP Consultant",
      "Software Engineer"
    ]
  },
  {
    name: "Cognizant",
    sector: "IT Services",
    industry: "Information Technology",
    location: "Chennai, India",
    website: "https://www.cognizant.com",
    description: "IT consulting and digital technology services company.",
    roles: [
      "Programmer Analyst",
      "Java Developer",
      "Python Developer",
      "Software Engineer",
      "Full Stack Developer",
      "Cloud Engineer",
      "QA Engineer",
      "Application Support Engineer"
    ]
  },
  {
    name: "Capgemini",
    sector: "IT Consulting",
    industry: "Information Technology",
    location: "Mumbai, India",
    website: "https://www.capgemini.com",
    description: "Technology and business consulting services company.",
    roles: [
      "Software Engineer",
      "Java Developer",
      "Python Developer",
      "Cloud Engineer",
      "DevOps Engineer",
      "SAP Developer",
      "Automation Engineer",
      "QA Engineer"
    ]
  },
  {
    name: "IBM",
    sector: "Technology",
    industry: "Enterprise Technology",
    location: "Bengaluru, India",
    website: "https://www.ibm.com",
    description: "Enterprise technology, cloud computing and AI solutions company.",
    roles: [
      "Software Developer",
      "Java Engineer",
      "Cloud Developer",
      "AI Engineer",
      "DevOps Engineer",
      "Cybersecurity Engineer",
      "System Administrator",
      "Technical Consultant"
    ]
  },
  {
    name: "Microsoft",
    sector: "Software",
    industry: "Software Development",
    location: "Hyderabad, India",
    website: "https://www.microsoft.com",
    description: "Global software, cloud and technology company.",
    roles: [
      "Software Engineer",
      "Full Stack Engineer",
      "Cloud Solution Architect",
      "Azure Developer",
      "AI Engineer",
      "Product Manager",
      "Security Engineer",
      "Technical Support Engineer"
    ]
  },
  {
    name: "Google",
    sector: "Technology",
    industry: "Internet and Software",
    location: "Bengaluru, India",
    website: "https://www.google.com",
    description: "Technology company specializing in internet services and software.",
    roles: [
      "Software Engineer",
      "Frontend Developer",
      "Backend Developer",
      "Cloud Engineer",
      "Android Developer",
      "Site Reliability Engineer",
      "Security Engineer",
      "Product Designer"
    ]
  },
  {
    name: "Amazon",
    sector: "E-commerce and Technology",
    industry: "Technology",
    location: "Bengaluru, India",
    website: "https://www.amazon.jobs",
    description: "Global e-commerce and cloud computing company.",
    roles: [
      "Software Development Engineer",
      "Java Developer",
      "Cloud Engineer",
      "DevOps Engineer",
      "Frontend Engineer",
      "Backend Engineer",
      "System Development Engineer",
      "Quality Assurance Engineer"
    ]
  },
  {
    name: "Oracle",
    sector: "Enterprise Software",
    industry: "Database and Cloud Technology",
    location: "Bengaluru, India",
    website: "https://www.oracle.com",
    description: "Enterprise database, software and cloud technology company.",
    roles: [
      "Software Developer",
      "Java Developer",
      "Database Administrator",
      "Cloud Engineer",
      "Application Developer",
      "Full Stack Developer",
      "Technical Consultant",
      "QA Engineer"
    ]
  },
  {
    name: "Cisco",
    sector: "Networking",
    industry: "Networking and Cybersecurity",
    location: "Bengaluru, India",
    website: "https://www.cisco.com",
    description: "Networking, cybersecurity and communication technology company.",
    roles: [
      "Network Engineer",
      "Software Engineer",
      "Security Engineer",
      "Cloud Engineer",
      "System Engineer",
      "Technical Support Engineer",
      "Automation Engineer",
      "Embedded Software Engineer"
    ]
  },
  {
    name: "Deloitte",
    sector: "Consulting",
    industry: "Professional Services",
    location: "Bengaluru, India",
    website: "https://www.deloitte.com",
    description: "Professional services company offering consulting and technology services.",
    roles: [
      "Technology Consultant",
      "Java Developer",
      "Cloud Consultant",
      "SAP Consultant",
      "Cybersecurity Consultant",
      "Software Engineer",
      "Full Stack Developer",
      "QA Engineer"
    ]
  },
  {
    name: "LTIMindtree",
    sector: "IT Services",
    industry: "Information Technology",
    location: "Mumbai, India",
    website: "https://www.ltimindtree.com",
    description: "Global technology consulting and digital solutions company.",
    roles: [
      "Graduate Engineer Trainee",
      "Software Engineer",
      "Java Developer",
      "Python Developer",
      "Cloud Engineer",
      "Full Stack Developer",
      "DevOps Engineer",
      "QA Engineer"
    ]
  },
  {
    name: "Persistent Systems",
    sector: "IT Services",
    industry: "Software Engineering",
    location: "Pune, India",
    website: "https://www.persistent.com",
    description: "Digital engineering and enterprise software services company.",
    roles: [
      "Software Engineer",
      "Java Developer",
      "Python Developer",
      "Full Stack Developer",
      "Cloud Engineer",
      "DevOps Engineer",
      "Automation Engineer",
      "QA Engineer"
    ]
  },
  {
    name: "Mphasis",
    sector: "IT Services",
    industry: "Information Technology",
    location: "Bengaluru, India",
    website: "https://www.mphasis.com",
    description: "IT services and digital transformation company.",
    roles: [
      "Software Engineer",
      "Java Developer",
      "Python Developer",
      "Cloud Engineer",
      "Application Developer",
      "Technical Support Engineer",
      "QA Engineer",
      "DevOps Engineer"
    ]
  },
  {
    name: "Zoho",
    sector: "Software",
    industry: "Software Products",
    location: "Chennai, India",
    website: "https://www.zoho.com",
    description: "Software product company offering business and productivity applications.",
    roles: [
      "Software Developer",
      "Java Developer",
      "Python Developer",
      "Frontend Developer",
      "Backend Developer",
      "Product Engineer",
      "Technical Support Engineer",
      "Mobile App Developer"
    ]
  },
  {
    name: "Freshworks",
    sector: "Software",
    industry: "SaaS",
    location: "Chennai, India",
    website: "https://www.freshworks.com",
    description: "Software-as-a-service company providing customer and employee experience products.",
    roles: [
      "Software Engineer",
      "Frontend Developer",
      "Backend Developer",
      "Full Stack Developer",
      "Java Developer",
      "Cloud Engineer",
      "Product Designer",
      "QA Engineer"
    ]
  }
];

async function seedCompanies() {
  try {
    await connectDB();

    console.log("Connected to MongoDB Atlas.");
    console.log("Adding company directory records...");

    let added = 0;
    let updated = 0;

    for (const company of companies) {
      const existing = await Company.findOne({
        name: company.name
      });

      await Company.findOneAndUpdate(
        { name: company.name },
        { $set: company },
        {
          upsert: true,
          new: true,
          runValidators: true,
          setDefaultsOnInsert: true
        }
      );

      if (existing) {
        updated++;
        console.log("Updated:", company.name);
      } else {
        added++;
        console.log("Added:", company.name);
      }
    }

    console.log("--------------------------------");
    console.log("COMPANY DIRECTORY COMPLETED");
    console.log("New companies:", added);
    console.log("Updated companies:", updated);
    console.log("Total company records processed:", companies.length);
    console.log("--------------------------------");

  } catch (error) {
    console.error("COMPANY SEED ERROR:", error);

    process.exitCode = 1;

  } finally {
    const mongoose = require("mongoose");

    await mongoose.disconnect();
  }
}

seedCompanies();
