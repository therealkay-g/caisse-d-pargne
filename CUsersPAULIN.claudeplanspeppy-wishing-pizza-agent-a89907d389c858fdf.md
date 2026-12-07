# Implementation Plan: Loan Creation Fix & Secure Admin Setup

## Overview
This plan addresses two primary goals: improving the precision and reliability of loan creation by using cent-based storage and implementing a first-run administrator setup process to replace hardcoded default credentials.

## Task 1: Fix \`handleCreateLoan\` in \`src/renderer/App.tsx\`

### Objective
Ensure loan amounts are stored as integers (cents) to avoid floating point errors and migrate from a generic \`insert\` call to a specialized \`createLoan\` IPC handler.

### Implementation Steps
1.  **Update Amount Calculations**:
    - In \`handleCreateLoan\`, replace the float calculations for \`principal\`, \`interestAmount\`, and \`totalDue\`.
    - Use \`Math.round(value * 100)\` to convert these to cents.
2.  **Clean Loan Payload**:
    - Construct a \`loanPayload\` object that contains only the fields required by the backend (excluding UI-only state if any).
3.  **Migrate to \`createLoan\` API**:
    - Replace \`await window.electronAPI.insert('loans', newLoan)\` with \`await window.electronAPI.createLoan(loanPayload)\`.
4.  **Enhanced Error Handling**:
    - Capture the response: \`const res = await window.electronAPI.createLoan(loanPayload);\`.
    - Check \`res.success\`.
    - If \`false\`, call \`showToast(res.message || "Erreur lors de la création du prêt", "danger")\` and return early.
    - If \`true\`, proceed to create the WhatsApp notification and show the success toast.

---

## Task 2: Secure Admin Password Setup (First-Run)

### Objective
Remove the default \`admin/admin\` credentials and allow the first user to configure the administrator account upon the first launch of the application.

### Implementation Steps

#### 1. Backend Changes (\`src/main/database.ts\` & \`src/main/main.ts\`)
- **Database Initialization**:
    - Modify \`createDefaultDb\` in \`src/main/database.ts\` to initialize \`users\` as an empty array \`[]\` instead of creating the default admin user.
- **First-Run Detection**:
    - Create a new IPC handler \`auth:checkFirstRun\` in \`src/main/main.ts\` that returns \`true\` if \`getCollection('users').length === 0\`.
- **Admin Account Setup**:
    - Create a new IPC handler \`auth:setupAdmin\` in \`src/main/main.ts\`.
    - This handler should:
        - Validate that the \`users\` collection is still empty (prevent double setup).
        - Validate that required fields (username, password, security question, security answer) are provided.
        - Hash the password and security answer using \`bcrypt\`.
        - Create the \`User\` object and \`insert\` it into the \`users\` collection.
        - Return \`{ success: true }\` or \`{ success: false, message: "..." }\`.

#### 2. Preload Bridge (\`src/main/preload.ts\`)
- Expose the new IPC methods to the renderer:
    - \`checkFirstRun: () => Promise<boolean>\`
    - \`setupAdmin: (data: any) => Promise<{ success: boolean, message: string own }>\`

#### 3. Frontend Changes (\`src/renderer/App.tsx\`)
- **State Management**:
    - Add a state variable \`isFirstRun\` (default \`false\`).
- **Lifecycle Integration**:
    - Add a \`useEffect\` that calls \`window.electronAPI.checkFirstRun()\` on mount and updates \`isFirstRun\`.
- **UI Implementation**:
    - Create a "First-Run Setup" modal/overlay that appears if \`isFirstRun\` is true.
    - This modal should block all other UI interactions.
    - Provide a form with:
        - Username
        - Password & Confirm Password (with validation that they match).
        - Security Question
        - Security Answer
    - On submit, call \`window.electronAPI.setupAdmin(formData)\`.
    - On success:
        - Set \`isFirstRun\` to \`false\`.
        - Show a success toast.
        - Redirect to the login screen.

## Critical Files for Implementation
- \`src/renderer/App.tsx\`
- \`src/main/main.ts\`
- \`src/main/database.ts\`
- \`src/main/preload.ts\`
