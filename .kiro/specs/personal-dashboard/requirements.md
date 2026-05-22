# Requirements Document

## Introduction

A personal dashboard web app built with HTML, CSS, and Vanilla JavaScript. It runs entirely in the browser with no backend — all data is persisted via the Local Storage API. The dashboard provides a greeting with the current time and date, a configurable Pomodoro focus timer, a to-do list with full CRUD operations, and a quick-links panel for favorite websites. Additional challenges include light/dark mode, a custom user name in the greeting, adjustable Pomodoro duration, duplicate task prevention, and task sorting.

The app is deployable as a static site on GitHub Pages and can also be used as a standalone browser extension.

---

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **User**: The person using the Dashboard in a browser.
- **Local_Storage**: The browser's `localStorage` API used for all client-side data persistence.
- **Greeting_Widget**: The UI section that displays the current time, date, and a personalized greeting.
- **Focus_Timer**: The Pomodoro-style countdown timer widget.
- **Todo_List**: The widget that manages the User's task items.
- **Task**: A single to-do item with a title, completion state, and creation timestamp.
- **Quick_Links**: The widget that displays and manages shortcut buttons to favorite URLs.
- **Link**: A single quick-link entry with a label and a URL.
- **Theme**: The visual color scheme of the Dashboard — either `light` or `dark`.
- **Pomodoro_Duration**: The configurable countdown length for the Focus_Timer, defaulting to 25 minutes.

---

## Requirements

### Requirement 1: Display Current Time and Date

**User Story:** As a User, I want to see the current time and date on the dashboard, so that I always have an at-a-glance reference without switching tabs.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM:SS format, sourced from the user's local system timezone, updated every second.
2. THE Greeting_Widget SHALL display the current date in the format "Weekday, DD Month YYYY" (e.g., "Monday, 14 July 2025"), sourced from the user's local system timezone.
3. WHEN the Dashboard page loads, THE Greeting_Widget SHALL begin updating the time display within 1 second without requiring any User interaction.

---

### Requirement 2: Time-Based Greeting

**User Story:** As a User, I want to see a greeting that reflects the time of day, so that the dashboard feels personal and contextually relevant.

#### Acceptance Criteria

1. WHEN the current hour is between 05:00 and 11:59, THE Greeting_Widget SHALL display the greeting "Good Morning".
2. WHEN the current hour is between 12:00 and 17:59, THE Greeting_Widget SHALL display the greeting "Good Afternoon".
3. WHEN the current hour is between 18:00 and 20:59, THE Greeting_Widget SHALL display the greeting "Good Evening".
4. WHEN the current hour is between 21:00 and 23:59, OR between 00:00 and 04:59, THE Greeting_Widget SHALL display the greeting "Good Night".
5. THE Greeting_Widget SHALL use the user's local device time as the timezone source for all greeting calculations.
6. WHEN the hour changes while the Dashboard is open, THE Greeting_Widget SHALL update the greeting text automatically without requiring a page reload.
7. IF the local time cannot be determined, THEN THE Greeting_Widget SHALL display a neutral fallback greeting (e.g., "Hello").

---

### Requirement 3: Custom Name in Greeting

**User Story:** As a User, I want to set my name so that the greeting addresses me personally.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display an input field or prompt that allows the User to enter a custom name of up to 50 characters.
2. WHEN the User submits a non-empty, non-whitespace-only name, THE Greeting_Widget SHALL append the trimmed name to the greeting message (e.g., "Good Morning, Bima!").
3. WHEN the User submits a non-empty, non-whitespace-only name, THE Dashboard SHALL persist the trimmed name to Local_Storage.
4. WHEN the Dashboard loads and a saved name exists in Local_Storage, THE Greeting_Widget SHALL display the saved name without requiring the User to re-enter it.
5. IF the User submits an empty or whitespace-only name, THEN THE Greeting_Widget SHALL display the greeting without a name suffix and SHALL NOT update the stored name.

---

### Requirement 4: Focus Timer

**User Story:** As a User, I want a countdown timer so that I can track focused work sessions.

#### Acceptance Criteria

1. THE Focus_Timer SHALL display the remaining time in MM:SS format.
2. WHEN the User clicks the Start button, THE Focus_Timer SHALL begin counting down from the current Pomodoro_Duration.
3. WHEN the Focus_Timer reaches 00:00, THE Focus_Timer SHALL stop automatically and play an audio cue to notify the User.
4. WHEN the User clicks the Stop button while the Focus_Timer is counting down, THE Focus_Timer SHALL pause the countdown at the current remaining time.
5. WHEN the User clicks the Start button while the Focus_Timer is paused, THE Focus_Timer SHALL resume counting down from the paused remaining time.
6. WHEN the User clicks the Reset button, THE Focus_Timer SHALL stop any active countdown and reset the displayed time to the current Pomodoro_Duration without starting automatically.
7. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL disable the Start button and enable the Stop button.
8. WHEN the Focus_Timer is stopped or paused, THE Focus_Timer SHALL enable the Start button and disable the Stop button.

---

### Requirement 5: Configurable Pomodoro Duration

**User Story:** As a User, I want to change the timer duration, so that I can adapt the focus session length to my workflow.

#### Acceptance Criteria

1. THE Focus_Timer SHALL provide an input control that allows the User to set the Pomodoro_Duration in whole minutes, with a minimum value of 1 minute and a maximum value of 120 minutes.
2. WHEN the User sets a new Pomodoro_Duration and the Focus_Timer is in an idle (stopped) state, THE Focus_Timer SHALL immediately update the displayed time to reflect the new duration.
3. WHEN the User sets a new Pomodoro_Duration, THE Dashboard SHALL persist the value to Local_Storage.
4. WHEN the Dashboard loads, THE Focus_Timer SHALL restore the Pomodoro_Duration from Local_Storage, defaulting to 25 minutes if no saved value exists or if the stored value is outside the valid 1–120 minute range.
5. IF the User enters a Pomodoro_Duration outside the range of 1–120 minutes, THEN THE Focus_Timer SHALL visually indicate the error, reject the input, and retain the previous valid Pomodoro_Duration.
6. WHILE the Focus_Timer is actively counting down, THE Focus_Timer SHALL disable the duration input control to prevent changes mid-session.

---

### Requirement 6: To-Do List — Add Tasks

**User Story:** As a User, I want to add tasks to a list, so that I can track what I need to accomplish.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a text input field and an "Add" button for creating new Tasks.
2. WHEN the User submits a non-empty, non-whitespace-only task title of up to 200 characters, THE Todo_List SHALL add the Task to the list, clear the input field, and persist all Tasks to Local_Storage.
3. IF the User submits an empty or whitespace-only task title, THEN THE Todo_List SHALL reject the input, display an inline validation message, and retain the current input value.
4. WHEN the Dashboard loads, THE Todo_List SHALL restore all Tasks from Local_Storage and render them in the list.
5. IF Local_Storage is unavailable when the Dashboard loads, THEN THE Todo_List SHALL render an empty list and display a non-blocking warning to the User.

---

### Requirement 7: To-Do List — Prevent Duplicate Tasks

**User Story:** As a User, I want the app to prevent me from adding duplicate tasks, so that my list stays clean and unambiguous.

#### Acceptance Criteria

1. WHEN the User submits a task title whose trimmed, case-insensitive value matches the trimmed, case-insensitive title of any existing Task, THE Todo_List SHALL reject the input and display an inline message indicating the Task already exists.
2. THE Todo_List SHALL perform the duplicate check against the trimmed, case-insensitive version of both the new title and all existing Task titles.
3. WHEN the duplicate check rejects the input, THE Todo_List SHALL retain the current input value so the User can modify it without retyping.

---

### Requirement 8: To-Do List — Edit Tasks

**User Story:** As a User, I want to edit existing tasks, so that I can correct or update task descriptions.

#### Acceptance Criteria

1. THE Todo_List SHALL provide an edit control for each Task that, when activated, replaces the task title display with an editable input field pre-populated with the current task title.
2. WHEN the User saves an edited task title (by pressing Enter or clicking a Save button) that is non-empty, non-whitespace-only, does not exceed 200 characters, and does not duplicate another existing Task title (case-insensitive), THE Todo_List SHALL update the Task and persist the change to Local_Storage.
3. IF the User saves an edited task title that is empty or whitespace-only, THEN THE Todo_List SHALL reject the change, retain the original task title, and revert the edit field to the original value.
4. IF the User saves an edited task title that duplicates another existing Task title (case-insensitive), THEN THE Todo_List SHALL reject the change, display a duplicate warning, and keep the edit field open with the duplicate value for correction.
5. WHEN the User cancels an edit (by pressing Escape or clicking a Cancel button), THE Todo_List SHALL discard the change and restore the original task title display.

---

### Requirement 9: To-Do List — Complete and Delete Tasks

**User Story:** As a User, I want to mark tasks as done and delete tasks, so that I can manage my list as I make progress.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a checkbox or toggle for each Task that marks it as complete.
2. WHEN the User marks a Task as complete, THE Todo_List SHALL apply strikethrough text and reduced opacity to visually distinguish the completed Task, and SHALL persist the updated state to Local_Storage.
3. WHEN the User marks a completed Task as incomplete, THE Todo_List SHALL remove the strikethrough and reduced opacity styling and SHALL persist the updated state to Local_Storage.
4. THE Todo_List SHALL provide a delete control for each Task.
5. WHEN the User activates the delete control for a Task, THE Todo_List SHALL remove the Task from the list and persist the updated list to Local_Storage.
6. IF a Local_Storage write fails during a complete or delete operation, THEN THE Todo_List SHALL display a non-blocking error message and revert the UI change to maintain consistency with the stored state.

---

### Requirement 10: To-Do List — Sort Tasks

**User Story:** As a User, I want to sort my task list, so that I can view tasks in a meaningful order.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a sort control with exactly the following options: "Default" (creation order), "A–Z" (alphabetical ascending), "Z–A" (alphabetical descending), and "Completed Last".
2. WHEN the User selects a sort option, THE Todo_List SHALL re-render the task list in the selected order without modifying the underlying stored order.
3. WHEN the Dashboard loads, THE Todo_List SHALL restore the last selected sort option from Local_Storage and apply it to the rendered list; IF no saved sort preference exists, THE Todo_List SHALL default to "Default" order.
4. WHEN sorting alphabetically ("A–Z" or "Z–A"), THE Todo_List SHALL perform the comparison case-insensitively against the trimmed task title.
5. WHEN the "Completed Last" sort option is selected, THE Todo_List SHALL sort incomplete tasks before completed tasks, and within each group SHALL maintain the original creation order as a secondary sort.

---

### Requirement 11: Quick Links — Add and Display Links

**User Story:** As a User, I want to save and display shortcut buttons to my favorite websites, so that I can navigate to them quickly from the dashboard.

#### Acceptance Criteria

1. THE Quick_Links SHALL provide an input field for a link label (up to 50 characters) and a URL input field, and an "Add" button.
2. WHEN the User submits a non-empty label and a URL beginning with `http://` or `https://`, THE Quick_Links SHALL add the Link, render it as a clickable button, and persist all Links to Local_Storage, up to a maximum of 20 Links.
3. WHEN the User clicks a Link button, THE Dashboard SHALL open the corresponding URL in a new browser tab.
4. IF the User submits an empty label or a URL that does not begin with `http://` or `https://`, THEN THE Quick_Links SHALL reject the input and display an inline validation message.
5. WHEN the Dashboard loads, THE Quick_Links SHALL restore all Links from Local_Storage and render them as clickable buttons; IF the stored data is corrupted or unreadable, THE Quick_Links SHALL render an empty panel and display a non-blocking warning.
6. IF the User attempts to add a Link when 20 Links already exist, THEN THE Quick_Links SHALL reject the input and display a message indicating the maximum number of links has been reached.

---

### Requirement 12: Quick Links — Delete Links

**User Story:** As a User, I want to remove quick links I no longer need, so that the panel stays relevant.

#### Acceptance Criteria

1. THE Quick_Links SHALL provide a visible delete control for each Link button.
2. WHEN the User activates the delete control for a Link, THE Quick_Links SHALL immediately remove the Link from the panel and persist the updated list to Local_Storage.
3. WHEN the User activates the delete control for a Link, THE Quick_Links SHALL NOT require a confirmation dialog before removing the Link.

---

### Requirement 13: Light / Dark Mode

**User Story:** As a User, I want to toggle between light and dark themes, so that I can use the dashboard comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a toggle control that switches the Theme between `light` and `dark`.
2. WHEN the User activates the theme toggle, THE Dashboard SHALL apply the selected Theme to all visible UI components — including backgrounds, text, borders, and icons — within 100 milliseconds, without a page reload.
3. WHEN the User activates the theme toggle, THE Dashboard SHALL persist the selected Theme to Local_Storage.
4. WHEN the Dashboard loads, THE Dashboard SHALL restore the saved Theme from Local_Storage and apply it before the first visible paint, such that no flash of the opposite theme is observable.
5. IF no saved Theme exists in Local_Storage, THEN THE Dashboard SHALL apply the Theme that matches the User's OS-level color scheme preference (`prefers-color-scheme` media query).
6. IF no saved Theme exists in Local_Storage AND the `prefers-color-scheme` media query returns no preference, THEN THE Dashboard SHALL default to the `light` Theme.

---

### Requirement 14: Single-File Structure and Performance

**User Story:** As a User, I want the dashboard to load quickly and be easy to deploy, so that I can use it without any build steps or server setup.

#### Acceptance Criteria

1. THE Dashboard SHALL consist of exactly one HTML file, one CSS file located in a `css/` directory, and one JavaScript file located in a `js/` directory.
2. THE Dashboard SHALL display all widgets in a fully interactive state within 2 seconds when loaded over a connection with a download speed of at least 10 Mbps, measured from navigation start to the point where all widgets are visible and respond to user input.
3. THE Dashboard SHALL function correctly — meaning all widgets render, all interactions respond, and all Local_Storage operations succeed — in the latest stable versions of Chrome, Firefox, Edge, and Safari without requiring any plugins or extensions.
4. THE Dashboard SHALL require no backend server, build tool, or package manager to run.
