# HealthTrack

### Personal Health, Nutrition & Fitness Management System

HealthTrack is a full-stack web application designed to help users manage their health, track nutritional intake, monitor medical reports, and achieve personalized fitness goals through an intelligent, rule-based nutrition recommendation engine.

The platform is designed to operate independently without relying on paid AI APIs or external large language models.

## Project Status

**Phase C functionality is implemented; Phase D local acceptance passed with production blockers documented.**

See the [Phase D production-readiness report](docs/PHASE-D-PRODUCTION-READINESS-REPORT.md) and [final acceptance checklist](docs/FINAL-ACCEPTANCE-CHECKLIST.md). This repository has not been deployed to production.

Requirements: [master requirements](docs/MASTER-REQUIREMENTS.md), [implementation status](docs/IMPLEMENTATION-STATUS.md), [Phase C report](docs/PHASE-C-FUNCTIONALITY-REPORT.md), [manual acceptance checklist](docs/MANUAL-TESTING-CHECKLIST.md), [security and privacy](docs/SECURITY-AND-PRIVACY.md), [backup and recovery](docs/BACKUP-AND-RECOVERY.md), and [production deployment](docs/PRODUCTION-DEPLOYMENT-GUIDE.md).

## Project Objectives

- Provide personalized health and nutrition management.
- Generate diet plans based on individual health profiles and fitness goals.
- Track daily food consumption and nutritional intake.
- Monitor medical reports and health indicators.
- Provide secure, independent accounts for multiple users.
- Deliver a professional and responsive user experience.
- Operate without paid AI API dependencies.

## Implemented product areas

### 1. User Authentication & Management

- User registration and login
- Secure password hashing
- Session management
- User-specific data access
- Profile management
- Account and data deletion
- Role-based access control

### 2. Personal Health Profile

- Age and gender
- Height and weight
- Target weight
- Body measurements
- Body fat percentage
- Activity level
- Medical conditions
- Food allergies
- Dietary preferences
- Sleep and water intake

### 3. Body & Fitness Calculations

- Body Mass Index (BMI)
- Basal Metabolic Rate (BMR)
- Total Daily Energy Expenditure (TDEE)
- Daily calorie requirements
- Protein requirements
- Macronutrient distribution
- Vitamin and mineral requirements
- Interactive BMI meter

### 4. Medical Report Management

- Medical report uploads in PDF and image formats
- Manual medical test entry
- OCR-based report extraction
- User verification of extracted values
- Complete Blood Count (CBC)
- Hemoglobin tracking
- Iron and ferritin profiles
- Vitamin and mineral profiles
- Blood sugar and HbA1c
- Lipid profiles
- Liver and kidney function tests
- Thyroid profiles
- Custom medical test fields
- Medical report history and comparison
- Reference range-based alerts

### 5. Health & Fitness Goals

- Hemoglobin improvement support
- Iron and vitamin deficiency nutrition support
- Weight loss
- Weight gain
- Body fat reduction
- Muscle gain
- Body recomposition
- Weight maintenance
- Strength and stamina improvement
- General health improvement
- Gym and non-gym nutrition plans

### 6. Smart Nutrition Engine

A custom rule-based recommendation engine designed to generate personalized nutrition plans without external AI services.

The engine will include:

- Body calculation engine
- Nutrient requirement engine
- Medical safety rules
- Fitness goal management
- Food matching algorithms
- Diet optimization algorithms
- Meal planning engine
- Food replacement engine
- Nutrition tracking engine
- Progress analysis engine

Nutrition calculations will use structured food composition data and validated nutritional reference values.

### 7. Personalized Diet Planner

- Daily and weekly diet plans
- Seven-day meal planning
- Breakfast, lunch, dinner, and snacks
- Pre-workout and post-workout meals
- Gym-day and rest-day meal plans
- Personalized food quantities
- Meal timing recommendations
- Diet plan editing and regeneration
- Automatic grocery list generation

### 8. Daily Food Tracker

- Food selection using checkboxes
- Custom food quantity inputs
- Serving size selection
- Raw and cooked food variants
- Whole eggs and egg whites
- Cooking method selection
- Custom meal and food entries
- Automatic nutritional calculations
- Daily nutrition target comparison
- Food consumption history

### 9. Nutritional Tracking

**Macronutrients**

- Calories
- Protein
- Carbohydrates
- Fats
- Dietary fiber
- Sugar

**Vitamins**

- Vitamin A
- Vitamin B complex
- Vitamin C
- Vitamin D
- Vitamin E
- Vitamin K

**Minerals**

- Iron
- Calcium
- Magnesium
- Zinc
- Potassium
- Sodium
- Selenium
- Iodine

Additional nutrient tracking will depend on the availability and reliability of food composition data.

### 10. Dashboard & Analytics

- Personalized health dashboard
- Interactive BMI meter
- Current health and fitness goals
- Daily calorie consumption
- Protein and nutrient progress
- Daily, weekly, and monthly reports
- Weight progress charts
- Hemoglobin history
- Medical report comparison
- Water intake tracking
- Workout progress
- Nutritional target completion
- Health alerts and recommendations

### 11. Food & Recipe Database

- USDA FoodData Central dataset
- Pakistani local food database
- Food nutritional composition
- Food serving sizes
- Raw and cooked food variants
- Custom recipes
- Ingredient-based nutrition calculations

### 12. Additional Features

- Workout tracking
- Water intake tracking
- Sleep tracking
- Grocery list management
- Meal reminders
- Medical follow-up reminders
- PDF report exports
- Light and dark modes
- Responsive desktop and mobile layouts
- Administrative food database management

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Full-stack application framework |
| React | User interface |
| TypeScript | Programming language |
| Tailwind CSS | Application styling |
| shadcn/ui | UI component library |
| Base UI | Accessible UI primitives |
| MySQL / MariaDB | Relational database |
| Prisma ORM | Database management |
| Auth.js | Authentication |
| Recharts | Charts and analytics |
| Lucide React | Icons |
| React Hook Form | Form management |
| Zod | Data validation |
| Tesseract.js | Medical report OCR |
| PDF.js | PDF report processing |
| USDA FoodData Central | Food nutrition data |
| Custom Nutrition Engine | Personalized diet recommendations |

## System Architecture

```text
Next.js Frontend
        |
Next.js Backend / API
        |
Authentication & Authorization
        |
Nutrition Engine + Medical Safety Engine
        |
Prisma ORM
        |
MySQL / MariaDB Database
```

## Local Development Environment

| Component | Configuration |
|---|---|
| Operating System | Windows |
| Node.js | v24.20.0 |
| NPM | 11.19.0 |
| Git | 2.56.1 |
| Database Server | XAMPP MariaDB 10.4.32 on 127.0.0.1:3306 (local development only) |
| Database Name | healthtrack_db |
| Development Server | localhost:3000 |

## Getting Started

### Prerequisites

- Node.js
- NPM
- Git
- Supported MariaDB LTS and separate runtime and migration accounts

### Install Dependencies

```bash
npm ci
```

### Database Setup

Use [.env.example](.env.example) to configure the dedicated database, a separate shadow schema and your authentication secret. See [deployment](docs/DEPLOYMENT.md) for the Windows service and permissions. Apply the current migration, generate the client and seed the reference definitions.

```bash
npx prisma migrate deploy
npx prisma generate
npx prisma db seed
```

See [nutrition data sources](docs/NUTRITION-DATA-SOURCES.md) for the optional USDA catalog import. Use a separate verified email sender to enable password recovery. The [API notes](docs/API.md) describe the email settings and current routes.

### Start Development Server

```bash
npm run dev -- --hostname 127.0.0.1
```

Open the application at:

http://localhost:3000

## Development Roadmap

- [x] Verify local development tools
- [x] Initialize Next.js project
- [x] Configure TypeScript
- [x] Configure Tailwind CSS
- [x] Create local MariaDB database
- [x] Initialize local Git repository
- [x] Configure personal Git identity
- [ ] Complete shadcn/ui setup
- [ ] Configure Prisma ORM
- [ ] Verify database connection
- [ ] Implement database schema
- [ ] Implement authentication
- [ ] Build dashboard layout
- [ ] Implement health profile management
- [ ] Implement medical report management
- [ ] Import food nutrition database
- [ ] Develop smart nutrition engine
- [ ] Implement personalized diet planner
- [ ] Implement daily food tracker
- [ ] Implement progress analytics
- [ ] Implement workout and activity tracking
- [ ] Implement grocery list management
- [ ] Complete security and privacy testing
- [ ] Complete responsive design
- [ ] Prepare production deployment

## Design System

The application will follow a modern healthcare and fitness dashboard design.

| Color | Hex Code |
|---|---|
| Primary | #123D35 |
| Secondary | #159B80 |
| Soft Accent | #E8F5F0 |
| Background | #F5F7FA |
| Warning | #E6A04A |
| Critical | #DC5260 |

**Typography:** Geist

**Icon Library:** Lucide

**UI Preset:** Nova

## Privacy & Security

- Secure user authentication
- User-specific data isolation
- Server-side authorization
- Secure password hashing
- Private medical report storage
- Input validation
- Protection of sensitive health information
- Secure environment variable management
- User-controlled data deletion

Real medical reports, database backups, credentials, and sensitive user information must never be committed to the Git repository.

## AI Independence

HealthTrack is designed to operate without:

- OpenAI API
- Paid AI APIs
- Ollama
- Llama
- Qwen
- Gemma

Core recommendations will be generated using deterministic calculations, structured nutrition data, medical safety rules, and mathematical optimization algorithms.

Optional AI integrations may be considered in future releases.

## Medical Disclaimer

HealthTrack is intended for health awareness, nutrition planning, and fitness tracking. It is not a medical diagnostic tool and does not replace professional medical advice, diagnosis, or treatment.

Medical and nutritional rules must be validated against reliable clinical references before production use.

## Developer

**Muhammad Zubair**

## License

Private project. All rights reserved.
