# Real Estate Salary Calculator (Chrome Extension MVP)

## What it does
- On Zillow / Redfin / Realtor / Homes listings, shows a **"Salary Calc"** button.
- Click it to open a small panel.
- It will try to **auto-detect the listing price**, then compute:
  - Estimated monthly payment (PI + taxes + insurance + HOA + PMI)
  - Minimum salary (housing rule + DTI rule)
  - Recommended salary

## Quick test (Load unpacked)
1. Unzip this folder.
2. Open Chrome and go to `chrome://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked**.
5. Select the unzipped folder `real-estate-salary-calc-extension/`.
6. Visit a listing page (e.g., Zillow) and look for the **Salary Calc** button.

## Notes
- Settings are saved locally using `chrome.storage.local`.
- This is rule-of-thumb math only.
