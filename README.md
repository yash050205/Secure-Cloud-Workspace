# ☁️ Secure Cloud Workspace

A robust, serverless cloud storage and collaboration platform built to emulate enterprise file-sharing systems. Engineered with a decoupled AWS backend, it features strict Role-Based Access Control (RBAC), virtual hierarchical directories, and asynchronous peer-to-peer sharing.

## 🚀 Features

* **Granular Role-Based Access Control (RBAC):** Utilizes AWS Cognito User Groups to issue specific JWTs. Standard users operate in isolated environments, while authenticated Administrators unlock a hidden "System Monitor" to audit and force-delete flagged files system-wide.
* **Decoupled Serverless Architecture:** Optimized for cost and speed by separating binary data (stored in Amazon S3) from queryable metadata and folder logic (stored in Amazon DynamoDB).
* **Virtual Directory Routing:** Replaces rigid physical storage paths with a relational `parentId` database structure, allowing infinite folder nesting without complex file migrations.
* **Secure Peer-to-Peer Collaboration:** Users can grant specific access tiers (`View/Download` or `Reshare`) to external emails. Database `@auth` rules enforce absolute data privacy for unauthorized queries.
* **Asynchronous Notifications:** Integrated with the EmailJS API to silently dispatch real-time email alerts to collaborators without relying on a dedicated SMTP server.
* **Optimistic UI & Deduplication:** The React frontend utilizes custom hooks and JavaScript `Map` structures to instantly filter duplicate share payloads and render state changes without waiting for server responses.

## 🛠️ Tech Stack

**Frontend**
* React.js (Single Page Application)
* AWS Amplify UI Components (Responsive, accessible styling)

**Backend & Cloud Infrastructure**
* **Authentication:** Amazon Cognito (User Pools, JWT, RBAC)
* **API Layer:** AWS AppSync (GraphQL)
* **Database:** Amazon DynamoDB (NoSQL Metadata)
* **Storage:** Amazon Simple Storage Service (S3)

**Third-Party APIs**
* EmailJS (Client-side email dispatching)

## 📸 Application Gallery

> **Note:** Insert your actual screenshots here by dragging and dropping the image files directly into the GitHub editor!

* [Screenshot 1: The Profile & Dashboard]
* [Screenshot 2: Virtual Folder Navigation]
* [Screenshot 3: The Admin System Monitor]
* [Screenshot 4: Real-time Email Notification]

## 🧠 Architectural Highlights

### The S3 / DynamoDB Split
To ensure rapid query times, binary files (BLOBs) are never stored in the database. When a user uploads a file, the React client streams the raw data securely to an S3 bucket and receives a unique `s3Key`. It then fires a GraphQL mutation to DynamoDB, logging the file's size, owner, and `s3Key`. When downloading, the system uses the metadata to securely request a temporary, signed download URL from S3.

### Authorization over Authentication
Logging in is only the first step. Every GraphQL request is protected by strict ownership rules. If a user's `owner` tag does not match the file, and their email does not exist in the relational `Share` table for that specific file, AppSync outright rejects the query before it ever hits the database.

## 💻 Run Locally

To run this project locally, you will need an AWS account and the Amplify CLI installed.

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/yash050205/secure-cloud-workspace.git](https://github.com/yash050205/secure-cloud-workspace.git)
   cd secure-cloud-workspace
Install dependencies:

Bash
npm install
Initialize the AWS Environment:
(Requires Amplify CLI configured with an IAM user)

Bash
amplify init
amplify pull
Start the development server:

Bash
npm start
👨‍💻 Author
Yash Dharad

LinkedIn: [Your LinkedIn Profile URL]

GitHub: @yash050205

This project was developed as a comprehensive Software Engineering Lab demonstration focusing on cloud security and scalable web architecture.


***
