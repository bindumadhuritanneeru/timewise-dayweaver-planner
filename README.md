# Timewise Dayweaver Planner

# Build TimeWise AI — Phase 1: Functional Smart Timetable Prototype



Act as a senior full-stack developer, UI/UX designer, and software architect. Build a functional, mobile-first productivity web application called **TimeWise AI**. This is Phase 1 of a larger project that will eventually become an Android mobile application.



Do not build only a visual mockup. Implement working navigation, forms, validation, database persistence, and real task-management functionality.



## 1. Product vision



TimeWise AI helps students and other users organise their daily activities, manage their time, remember important tasks, and eventually use AI to improve their routines.



The long-term product will contain these 11 features:



1. Smart timetable

2. Adaptive reminders

3. Automatic rescheduling

4. Missed-task recovery

5. Progress dashboard

6. Voice input

7. AI routine coach

8. Context-aware reminders

9. Energy-based scheduling

10. Night-before preparation

11. Shared reminders



For this first phase, implement the core timetable, task management, dashboard, calendar/timeline, and persistent storage. Structure the application so that the remaining features can be added in later phases without rebuilding the entire project.



## 2. Technology and architecture



- Use Lovable's supported React and TypeScript web stack.

- Use a clean, reusable component architecture.

- Use Supabase or Lovable's supported backend for authentication and persistent database storage.

- Store tasks in the database rather than relying only on browser local storage.

- Keep business logic separate from UI components.

- Create reusable services for tasks, schedules, and future notifications.

- Use environment secrets for any future API keys. Never expose private keys in frontend code.

- Keep the backend independent of the web interface so a future Android client can reuse the same data and business logic through secure APIs.

- Use database migrations or the supported schema-management process for database changes.

- If a backend connection or configuration requires my action, explain the exact setup steps instead of pretending it is connected.



## 3. Visual design



Create a polished, modern, friendly productivity application.



Design direction:

- Product name: TimeWise AI

- Tagline: “Make time for what matters.”

- Clean, calm, professional interface

- Light background with deep navy text and tasteful blue or violet accents

- Rounded cards, subtle shadows, readable typography and consistent spacing

- Clear icons and meaningful empty states

- Accessible colour contrast and touch-friendly controls

- Avoid excessive gradients, unnecessary animations, and clutter

- Use responsive layouts designed for Android-sized screens first, while remaining attractive on desktop



Create a simple TimeWise AI logo or wordmark using the interface's visual design capabilities.



## 4. Required screens



### A. Welcome and onboarding



Create a welcome screen that introduces TimeWise AI.



Include:

- App name and tagline

- Short explanation of the app

- Get Started and Sign In actions

- A simple onboarding flow for preferred wake-up time, sleep time, and general daily availability



Allow users to skip optional onboarding questions and edit their preferences later.



### B. Authentication



Implement sign-up, sign-in, sign-out, and password recovery using the selected supported authentication system.



Ensure each authenticated user can access only their own private tasks and settings.



Show understandable loading states and error messages.



### C. Home dashboard



Create a dashboard containing:



- Greeting and current date

- Today's completion percentage

- Completed tasks versus total tasks

- Next upcoming task

- A chronological list of today's activities

- A clear Add Task action

- Quick actions to mark tasks complete, edit them, or postpone them

- A useful empty state when no tasks exist



Display real values calculated from saved tasks. Do not use hardcoded statistics after the user starts adding data.



### D. Add and edit task



Create a complete task form with these fields:



- Task title — required

- Description — optional

- Category — Study, Personal, Health, Work, Household, or Other

- Date

- Start time

- End time or duration

- Priority — Low, Medium, High, Urgent

- Deadline — optional

- Energy requirement — Low, Medium, High

- Recurrence — None, Daily, Weekly

- Notes — optional



Validate required fields, invalid times, end times before start times, and conflicting scheduled activities.



Allow users to save, edit, cancel, and delete tasks. Ask for confirmation before permanent deletion.



### E. Planner and calendar



Create a planner screen with:



- Day view

- Week view

- Chronological activity timeline

- Date navigation

- Clear indicators for completed, upcoming, and overdue activities

- A quick way to create tasks for a selected date



Use the same database records across the dashboard and planner. Updating a task in one screen must update the other.



### F. Task details



When a task is selected, display its complete details and actions:



- Mark complete or reopen

- Edit

- Postpone

- Delete

- View deadline, priority, category, and notes



For postponement, ask the user to select a new date or time. Prevent accidental scheduling conflicts.



### G. Settings and profile



Include settings for:

- Display name

- Wake-up and sleep preferences

- Preferred daily availability

- Default task duration

- Time format

- Notification preference placeholder for a later phase

- Sign-out



Persist relevant user preferences.



## 5. Database design



Create an appropriate database schema with user ownership and secure access policies.



At minimum, support these entities:



### Profiles

- User ID

- Display name

- Wake-up time

- Sleep time

- Daily availability

- Default task duration

- Created and updated timestamps



### Tasks

- Task ID

- Owner user ID

- Title

- Description

- Category

- Scheduled date

- Start time

- End time or duration

- Priority

- Optional deadline

- Energy requirement

- Recurrence

- Status

- Notes

- Created and updated timestamps



Use a suitable status model, such as pending, completed, and cancelled. Derive overdue status from the deadline or scheduled time rather than incorrectly treating every unfinished task as overdue.



Use proper date and time handling, including the user's local time zone where relevant.



Add indexes where useful and enforce row-level security so users cannot read or modify another user's private records.



Keep the design extensible for future tables such as reminders, task events, groups, shared tasks, and user insights. Do not implement unnecessary empty tables just to imitate future functionality.



## 6. Core scheduling logic



Implement a reusable scheduling service that can:



- Sort tasks chronologically

- Detect overlapping scheduled activities

- Validate a proposed time slot

- Identify free intervals within a user's available hours

- Calculate completion statistics

- Identify tasks that are overdue or approaching their deadline



For this phase, show clear warnings when conflicts occur. Do not silently move existing tasks.



Prepare the scheduling service so automatic rescheduling, missed-task recovery, and energy-based scheduling can be added later.



## 7. Prepare for future AI features



Do not attempt to build every advanced feature in Phase 1.



Instead, establish clean extension points for:



- Adaptive reminders and notification scheduling

- Voice-to-task input

- AI routine coaching

- Automatic rescheduling

- Missed-task recovery

- Context-aware reminders

- Energy-based task placement

- Night-before preparation

- Shared reminders and collaborative tasks

- Progress insights



These future features must not appear as fully functional when they are not implemented. If a feature is shown in the interface, label it clearly as “Coming soon” and do not create buttons that pretend to work.



Do not add a paid AI API dependency in Phase 1.



## 8. Navigation



On mobile, use a compact bottom navigation bar with:



- Home

- Planner

- Insights

- Shared

- Profile



For Phase 1, Home and Planner must be functional. Insights and Shared can display well-designed “Coming soon” pages, while Profile must support the available settings.



On larger screens, use an appropriate sidebar or responsive navigation.



Ensure navigation works correctly and does not lead to blank pages.



## 9. Functional requirements



- Every visible active button must perform its stated action.

- Forms must validate input and display understandable errors.

- Saved tasks must persist after refreshing the page and signing out and back in.

- The dashboard and planner must display consistent task data.

- Empty, loading, success, and failure states must be implemented.

- Protect private pages behind authentication.

- Prevent duplicate submissions and handle backend errors.

- Ensure the layout works on small Android screens without horizontal overflow.

- Do not rely on mock data for the main user workflow.

- If demonstration data is provided, clearly distinguish it from the user's actual records.

- Do not claim that notifications, AI, voice input, or offline features work until they have been implemented and tested.



## 10. Testing and completion



After implementation, test these workflows:



1. Create an account and sign in.

2. Complete onboarding and save preferences.

3. Create a task and confirm it appears on the dashboard and planner.

4. Edit a task and confirm both screens update.

5. Mark a task complete and verify the progress statistics.

6. Attempt an overlapping time slot and verify the conflict warning.

7. Delete a task and verify the result.

8. Refresh the browser and verify persistence.

9. Sign out and sign in again.

10. Confirm that one user cannot access another user's private tasks.

11. Test on mobile-sized and desktop-sized screens.

12. Check all buttons, navigation links, forms, loading states, and error states.



Fix any discovered problems before considering the phase complete.



## 11. Development workflow



First, inspect the project structure and plan the database schema and screen components.



Then implement Phase 1 in a coherent, testable way. You may build in smaller steps internally, but do not leave the core workflow as a collection of disconnected screens.



At completion, provide:

- A summary of implemented functionality

- The database schema and security policies created

- Any setup actions I must perform

- Any known limitations

- A checklist of tests performed and their actual results

- A recommended sequence for Phase 2



**Final requirement:** Build a real, working Phase 1 TimeWise AI prototype with a mobile-first interface and an architecture that can later be extended into an Android app. Prioritise correctness, maintainability, and usable functionality over decorative effects.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://timewise-dayweaver-planner.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2d91c53f-62bf-4f1c-9bf3-2849f8661354).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
