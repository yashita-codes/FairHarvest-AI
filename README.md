# FairHarvest AI
### Every Harvest Deserves a Fair Price.

FairHarvest AI is an AI-powered agricultural market intelligence platform designed to help small and marginal farmers in Bihar make informed crop-selling decisions.

The platform aims to simplify agricultural market information by providing mandi price comparisons, net earnings calculations, MSP references and AI-assisted market insights.

## Live Demo

**Application:** https://ais-pre-vretmlrl6b6zjsvj52pelk-777665590790.asia-northeast1.run.app/

**GitHub Repository:** https://github.com/yashita-codes/FairHarvest-AI

## Problem Statement

Farmers often face difficulties when deciding where to sell their agricultural produce.

Some common challenges include:

- Limited access to nearby mandi prices.
- Difficulty comparing prices across different agricultural markets.
- Transportation and other expenses that affect actual earnings.
- Lack of accessible information about Minimum Support Price (MSP).
- Difficulty understanding which selling option provides better returns.

A market offering a higher selling price does not necessarily provide the highest net earnings because expenses vary between markets.

## Proposed Solution

FairHarvest AI provides a centralized platform where farmers can explore agricultural market information and compare different selling opportunities.

The platform focuses on helping farmers understand their potential earnings after accounting for transportation, loading, unloading and other expenses.

## Key Features

### 1. Mandi Price Comparison
- Compare agricultural market prices across different mandis.
- Filter markets by district and commodity.
- View minimum, maximum and modal prices.
- Check available reporting dates and data sources.
- Distinguish official records from demonstration data.

### 2. Net Earnings Calculator

Calculate estimated earnings from different selling opportunities.

The calculator considers:

- Quantity of harvested produce.
- Selling price per quintal.
- Transportation expenses.
- Loading and unloading charges.
- Market fees.
- Other expenses.

**Calculation Formula:**

```text
Gross Revenue = Quantity × Selling Price

Total Expenses = Transportation
               + Loading/Unloading
               + Market Fees
               + Other Expenses

Net Earnings = Gross Revenue - Total Expenses

Net Realization per Quintal = Net Earnings / Quantity
```

The calculator allows farmers to compare up to three selling options and identify the option with the highest estimated net earnings.

### 3. FairHarvest Advisor (AI Assistant)

An AI-assisted agricultural market information assistant designed to:

- Explain mandi price comparisons.
- Analyze estimated selling returns.
- Explain the impact of transportation costs.
- Help users understand their financial calculations.
- Answer questions about available market information.

The assistant is intended to use application data and calculated results when generating recommendations.

### 4. MSP Comparison

Provides a comparison between available market prices and applicable government-announced Minimum Support Prices, wherever verified information is available.

### 5. Market Insights

Provides agricultural market information and price trend analysis based on available datasets.

### 6. Saved Comparisons

Allows users to save and review previous market comparisons and earnings calculations.

## Supported Crops

The platform initially focuses on four agricultural commodities:

| Crop | Priority |
|---|---|
| Rice (Paddy) | Primary |
| Wheat | Supported |
| Maize | Supported |
| Potato | Supported |

Rice is the primary focus of the initial demonstration.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| JavaScript / TypeScript | Application logic |
| Tailwind CSS / CSS | User interface styling |
| Google Gemini API | AI assistant |
| Charting library | Data visualization |
| Local Storage | Saving comparisons in the prototype |
| Git and GitHub | Version control |

## Data Sources

The platform is designed to support agricultural market information from:

- Agmarknet
- data.gov.in (Open Government Data Platform India)
- Other verified government agricultural data sources.

### Data Transparency

FairHarvest AI distinguishes between:

1. Verified official market records.
2. Demonstration or sample records.
3. User-entered selling offers.

Sample prices are not represented as verified live market prices. Government API integration is identified only when it has actually been configured and tested.

## Target Users

- Small and marginal farmers in Bihar.
- Rice and other crop farmers.
- Farmers looking for agricultural market price information.
- Farmers interested in comparing selling opportunities and estimated earnings.

## Future Scope

Potential improvements and future developments include:

- Integration with real-time government agricultural datasets.
- Hindi and regional language support.
- Location-based mandi recommendations.
- More detailed historical price analysis.
- Verified buyer discovery.
- Additional agricultural commodities.
- Mobile application development.

## Installation and Setup

### Prerequisites

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/yashita-codes/FairHarvest-AI.git
```

### 2. Navigate to the Project Directory

```bash
cd FairHarvest-AI
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Add the required environment variables according to your application configuration.

Example:

```env
GEMINI_API_KEY=your_gemini_api_key
DATA_GOV_API_KEY=your_data_gov_api_key
```

Keep API keys private and never commit environment files containing secrets to GitHub.

### 5. Start the Development Server

```bash
npm run dev
```

Refer to the project's `package.json` for the available scripts and configuration.

## Project Information

| Detail | Information |
|---|---|
| Project Name | FairHarvest AI |
| Project Category | AI / AgriTech |
| Project Type | Individual Hackathon Project |
| Developer | Yashita |
| Development | Individual |

Vision : 

The objective of FairHarvest AI is to make agricultural market information easier to access and understand.

By combining market price comparisons, expense calculations and AI-assisted insights, the platform aims to help farmers make more informed decisions about where to sell their agricultural produce.

---

FairHarvest AI — Every Harvest Deserves a Fair Price.
