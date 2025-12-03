
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

function Get-PatternText($element) {
    if ($null -eq $element) { return $null }

    # 1. Try ValuePattern
    try {
        $valuePattern = $element.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
        if ($null -ne $valuePattern) {
            $val = $valuePattern.Current.Value
            if (![string]::IsNullOrWhiteSpace($val)) { return $val }
        }
    } catch {}

    # 2. Try TextPattern
    try {
        $textPattern = $element.GetCurrentPattern([System.Windows.Automation.TextPattern]::Pattern)
        if ($null -ne $textPattern) {
            $txt = $textPattern.DocumentRange.GetText(-1)
            if (![string]::IsNullOrWhiteSpace($txt)) { return $txt }
        }
    } catch {}

    # 3. Try LegacyIAccessiblePattern
    try {
        $legacyPattern = $element.GetCurrentPattern([System.Windows.Automation.LegacyIAccessiblePattern]::Pattern)
        if ($null -ne $legacyPattern) {
            $val = $legacyPattern.Current.Value
            if (![string]::IsNullOrWhiteSpace($val)) { return $val }
            if (![string]::IsNullOrWhiteSpace($legacyPattern.Current.Description)) { return $legacyPattern.Current.Description }
        }
    } catch {}

    return $null
}

try {
    $focus = [System.Windows.Automation.AutomationElement]::FocusedElement
    if ($null -ne $focus) {
        [Console]::Error.WriteLine("Focus: Class=$($focus.Current.ClassName), Type=$($focus.Current.ControlType.ProgrammaticName), Name='$($focus.Current.Name)'")

        # Try direct extraction first
        $text = Get-PatternText $focus
        if ($null -ne $text) {
            Write-Output $text
            exit
        }

        # If direct extraction failed, and it looks like a container/window, search descendants
        # Common containers: Window, Pane, Group, Custom
        $containers = @("ControlType.Window", "ControlType.Pane", "ControlType.Group", "ControlType.Custom")
        if ($containers -contains $focus.Current.ControlType.ProgrammaticName -or $focus.Current.ClassName -eq "Chrome_WidgetWin_1") {
            
            [Console]::Error.WriteLine("Searching descendants...")
            
            # Define conditions for interesting elements
            $cEdit = New-Object System.Windows.Automation.PropertyCondition ([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Edit)
            $cDoc = New-Object System.Windows.Automation.PropertyCondition ([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Document)
            $cText = New-Object System.Windows.Automation.PropertyCondition ([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Text)
            
            # Use array for OrCondition
            $orCond = New-Object System.Windows.Automation.OrCondition(@($cEdit, $cDoc, $cText))

            # Find all potential text elements (limit to first 5 to avoid hanging)
            $collection = $focus.FindAll([System.Windows.Automation.TreeScope]::Descendants, $orCond)
            
            [Console]::Error.WriteLine("Found $($collection.Count) descendants.")

            foreach ($element in $collection) {
                $text = Get-PatternText $element
                if ($null -ne $text) {
                    Write-Output $text
                    exit
                }
            }
        }
        
        # Last resort: Name
        if (![string]::IsNullOrWhiteSpace($focus.Current.Name)) {
            Write-Output $focus.Current.Name
        }
    }
} catch {
    [Console]::Error.WriteLine("Error: $_")
}
