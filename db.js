const mongoose = require("mongoose");

// ==============================
// USER SCHEMA
// ==============================

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ["applicant", "employer"],
    default: "applicant"
  }
}, { timestamps: true });

// ==============================
// PROFILE SCHEMA
// ==============================

const profileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    unique: true,
    sparse: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  fullName: String,
  careerType: {
    type: String,
    enum: ["Fresher", "Experienced"],
    default: "Fresher"
  },
  education: String,
  graduationYear: Number,
  projects: String,
  designation: String,
  experienceYears: Number,
  previousCompany: String,
  skills: [String],
  resumeAnalysis: mongoose.Schema.Types.Mixed
}, { timestamps: true });

// ==============================
// EXPANDED COMPANY SCHEMA
// ==============================

const companySchema = new mongoose.Schema({

  name: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },

  normalizedName: {
    type: String,
    trim: true,
    index: true
  },

  aliases: [{
    type: String,
    trim: true
  }],

  cin: {
    type: String,
    trim: true,
    default: ""
  },

  sector: {
    type: String,
    default: "Other"
  },

  industry: {
    type: String,
    default: "Other"
  },

  category: {
    type: String,
    default: ""
  },

  roles: [{
    type: String,
    trim: true
  }],

  website: {
    type: String,
    default: ""
  },

  description: {
    type: String,
    default: ""
  },

  location: {
    type: String,
    default: ""
  },

  state: {
    type: String,
    default: ""
  },

  registrationDate: {
    type: Date,
    default: null
  },

  companyStatus: {
    type: String,
    default: "Unknown"
  },

  companyType: {
    type: String,
    default: "Indian"
  },

  dataSource: {
    type: String,
    default: "CarrerNova AI"
  },

  verified: {
    type: Boolean,
    default: false
  }

}, { timestamps: true });

// ==============================
// JOB SCHEMA
// ==============================

const jobSchema = new mongoose.Schema({

  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Company"
  },

  role: {
    type: String,
    required: true
  },

  companyName: {
    type: String,
    required: true
  },

  location: String,

  jobType: {
    type: String,
    enum: ["Fresher", "Experienced", "Internship"],
    default: "Experienced"
  },

  salary: String,

  vacancies: {
    type: Number,
    default: 1
  },

  skills: [String],

  description: String,

  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

  isActive: {
    type: Boolean,
    default: true
  },

  source: {
    type: String,
    default: "CarrerNova AI"
  },

  externalId: {
    type: String,
    default: null
  },

  applicationUrl: {
    type: String,
    default: ""
  }

}, { timestamps: true });

// ==============================
// APPLICATION SCHEMA
// ==============================

const applicationSchema = new mongoose.Schema({

  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Job",
    required: true
  },

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  coverLetter: String,

  status: {
    type: String,
    enum: [
      "Submitted",
      "Shortlisted",
      "Under Review",
      "Rejected"
    ],
    default: "Submitted"
  },

  matchScore: {
    type: Number,
    default: 0
  }

}, { timestamps: true });

applicationSchema.index(
  { jobId: 1, userId: 1 },
  { unique: true }
);

// ==============================
// RESUME ANALYSIS SCHEMA
// ==============================

const Analysis = mongoose.model(
  "Analysis",
  new mongoose.Schema({

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    fileName: String,
    extractedSkills: [String],
    education: [String],
    experienceYears: Number,
    summary: String,
    strengths: [String],
    missingSkills: [String],
    recommendations: [String],

    matches: [{
      jobId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Job"
      },
      role: String,
      companyName: String,
      location: String,
      score: Number,
      matchedSkills: [String],
      missingSkills: [String],
      explanation: String
    }]

  }, { timestamps: true })
);

// ==============================
// SAVED JOB SCHEMA
// ==============================

const savedJobSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  jobKey: {
    type: String,
    required: true,
    trim: true
  },
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Job",
    default: null
  },
  source: {
    type: String,
    default: "CarrerNova AI"
  },
  role: String,
  companyName: String,
  location: String,
  jobType: String,
  salary: String,
  skills: [String],
  description: String,
  applicationUrl: {
    type: String,
    default: ""
  }
}, { timestamps: true });

savedJobSchema.index(
  { userId: 1, jobKey: 1 },
  { unique: true }
);

// ==============================
// CHAT HISTORY SCHEMA
// ==============================

const chatMessageSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  role: {
    type: String,
    enum: ["user", "assistant"],
    required: true
  },
  content: {
    type: String,
    required: true
  }
}, { timestamps: true });

// ==============================
// DATABASE MODELS
// ==============================

const User = mongoose.model("User", userSchema);
const Profile = mongoose.model("Profile", profileSchema);
const Company = mongoose.model("Company", companySchema);
const Job = mongoose.model("Job", jobSchema);
const Application = mongoose.model("Application", applicationSchema);
const SavedJob = mongoose.model("SavedJob", savedJobSchema);
const ChatMessage = mongoose.model("ChatMessage", chatMessageSchema);

// ==============================
// MONGODB CONNECTION
// ==============================

async function connectDB() {

  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing from .env file.");
  }

  await mongoose.connect(uri);

  console.log("MongoDB connected successfully");
}

// ==============================
// EXPORT MODULES
// ==============================

module.exports = {
  mongoose,
  connectDB,
  User,
  Profile,
  Company,
  Job,
  Application,
  Analysis,
  SavedJob,
  ChatMessage
};