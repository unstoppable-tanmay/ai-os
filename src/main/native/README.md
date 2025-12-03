# NativeAutomation Logic Explained

This .NET console application is designed to retrieve the text content from the currently focused user interface element (e.g., a text box, editor, or address bar) across different applications in Windows.

## The Challenge

Modern applications, especially those built with Electron (like VS Code, Discord, or the Antigravity app), often have complex Accessibility Trees.

- The "Focused Element" reported by Windows is often just a container (like the entire Window or a Document frame).
- This container usually reports its "Name" as the Window Title or a file path (e.g., `ai-os-mvp - Antigravity...` or `vscode-file://...`), not the text you are typing.
- The actual text input field is buried deep inside this container.

## The Solution: Smart Deep Search

The code uses the **UI Automation API** (`System.Windows.Automation`) to overcome these challenges using a multi-step strategy.

### 1. Main Entry Point (`Main`)

1.  **Identify Focus**: It gets the `AutomationElement.FocusedElement`.
2.  **Capture Context**: It records the `Current.Name` of this element as the `windowTitle`. We use this later to filter out "fake" text (if we find text that exactly matches the window title, we know it's not what the user typed).
3.  **Direct Attempt**: It tries to read text directly from the focused element using `GetTextFromElement`.
4.  **Deep Search**: If the direct text is "Invalid" (empty, matches window title, or looks like a system URI), it triggers `FindTextInDescendants`.

### 2. Text Extraction Strategies (`GetTextFromElement`)

To read text from a specific element, we try three strategies in order of reliability:

1.  **TextPattern (Gold Standard)**:
    - Used by rich text editors (VS Code, Word, Notepad).
    - We ask for `TextPattern.Pattern` and retrieve the text of the entire document range.
    - This is the most accurate way to get content.

2.  **ValuePattern (Simple Inputs)**:
    - Used by standard text boxes (Forms, Browser Address Bars).
    - We ask for `ValuePattern.Pattern`.
    - **Crucial Check**: We ignore elements that are `IsReadOnly`. This prevents us from reading static labels or non-editable text that might happen to have a value.

3.  **Name Property (Strict Fallback)**:
    - The `Name` property is a catch-all that often contains labels, button text, or window titles.
    - **Restriction**: We ONLY use this if the control type is explicitly `ControlType.Edit`.
    - We **DO NOT** use this for `ControlType.Document` because in Electron apps, the Document's name is almost always the Window Title (which we want to ignore).

### 3. The Deep Search (`FindTextInDescendants`)

If the focused element didn't give us good text, we assume it's a container. We perform a **Breadth-First Search (BFS)** of its children.

- **Queue-Based**: We look at immediate children first, then grandchildren, etc.
- **Limit**: We check up to 500 nodes to ensure performance.
- **Goal**: We return the _first_ descendant that provides "Valid" text (text that is not empty and does not match the Window Title).

### 4. Validation (`IsInvalidText`)

We consider text "Invalid" if:

- It is empty or null.
- It exactly matches the `windowTitle` (e.g., "Antigravity").
- It starts with system prefixes like `vscode-file://` (though this specific check was made optional in recent edits).

## Summary

By combining **Pattern Prioritization** (Text > Value > Name) with a **Smart Deep Search** that filters out UI noise (Window Titles), we can reliably extract the actual user content from complex applications.
