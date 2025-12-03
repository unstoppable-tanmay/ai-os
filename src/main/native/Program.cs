using System;
using System.Collections.Generic;
using System.Text;
using System.Windows.Automation;

namespace NativeAutomation
{
    class Program
    {
        static void Main(string[] args)
        {
            Console.OutputEncoding = Encoding.UTF8;

            try
            {
                var focusedElement = AutomationElement.FocusedElement;
                if (focusedElement != null)
                {
                    // Capture the Window Title to avoid returning it as "content"
                    string windowTitle = focusedElement.Current.Name;

                    // 1. Try to get text directly
                    string text = GetTextFromElement(focusedElement);

                    // 2. If invalid, Deep Search
                    if (IsInvalidText(text, windowTitle))
                    {
                        text = FindTextInDescendants(focusedElement, windowTitle);
                    }

                    if (!string.IsNullOrEmpty(text) && !text.Equals(windowTitle, StringComparison.OrdinalIgnoreCase))
                    {
                        Console.WriteLine(text);
                    }
                }
                else
                {
                    Console.WriteLine("No focused element found.");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error: {ex.Message}");
            }
        }

        static bool IsInvalidText(string text, string windowTitle)
        {
            if (string.IsNullOrEmpty(text)) return true;
            // if (text.StartsWith("vscode-file://") || text.StartsWith("file://")) return true;
            
            // If the text matches the window title, it's likely just the container's name, not content
            if (!string.IsNullOrEmpty(windowTitle) && text.Equals(windowTitle, StringComparison.OrdinalIgnoreCase)) return true;

            return false;
        }

        static string FindTextInDescendants(AutomationElement parent, string windowTitle)
        {
            var queue = new Queue<AutomationElement>();
            var walker = TreeWalker.ControlViewWalker;

            var child = walker.GetFirstChild(parent);
            while (child != null)
            {
                queue.Enqueue(child);
                child = walker.GetNextSibling(child);
            }

            int count = 0;
            int maxNodesToCheck = 500; 

            while (queue.Count > 0 && count < maxNodesToCheck)
            {
                var current = queue.Dequeue();
                count++;

                string text = GetTextFromElement(current);
                if (!IsInvalidText(text, windowTitle))
                {
                    return text;
                }

                child = walker.GetFirstChild(current);
                while (child != null)
                {
                    queue.Enqueue(child);
                    child = walker.GetNextSibling(child);
                }
            }

            return string.Empty;
        }

        static string GetTextFromElement(AutomationElement element)
        {
            try
            {
                // Strategy 1: TextPattern (Rich Editors)
                if (element.TryGetCurrentPattern(TextPattern.Pattern, out object textPatternObj))
                {
                    var textPattern = (TextPattern)textPatternObj;
                    string text = textPattern.DocumentRange.GetText(-1);
                    if (!string.IsNullOrEmpty(text)) return text;
                }

                // Strategy 2: ValuePattern (Simple Inputs)
                if (element.TryGetCurrentPattern(ValuePattern.Pattern, out object valuePatternObj))
                {
                    var valuePattern = (ValuePattern)valuePatternObj;
                    if (!valuePattern.Current.IsReadOnly)
                    {
                        string val = valuePattern.Current.Value;
                        if (!string.IsNullOrEmpty(val)) return val;
                    }
                }

                // Strategy 3: Name (Strict Fallback)
                var type = element.Current.ControlType;
                
                // Only use Name for 'Edit' controls. 
                // DO NOT use it for 'Document' controls because in Electron, the Document's name IS the Window Title.
                // We want to force Document controls to use TextPattern (Strategy 1).
                if (type == ControlType.Edit)
                {
                    string name = element.Current.Name;
                    if (!string.IsNullOrEmpty(name)) return name;
                }

                return string.Empty;
            }
            catch
            {
                return string.Empty;
            }
        }
    }
}
