# MyBirthdaysRepo

Chapter 26

Run `python3 -m http.server 8000` in this folder and visit http://localhost:8000. The app is static, with no backend. Run `npm run build` to validate the scripts and package a deployable copy in `dist/`. Use HTTP so the browser can load the Three.js module.

## Birthday overview

- The suggested hotel, birthday countdown and budget appear above the five-day plan. Tap the cake for confetti. The countdown ends at midnight Nairobi time on the selected birthday.
- **Change** compares the two accommodation options from the original plan. The hotel card shows the three-night estimate. The budget starts with the existing accommodation allowance, which can differ from that estimate. Choosing a property replaces the accommodation line with its estimate and updates the directions. Select the property name to open its listing.
- The chart shows the planned total in KES. Select a category to edit its costs. Transport includes train tickets, the rental car and fuel. Excursions include the marine safari and Gede and Marafa. Meals and extras include the contingency. The budget card compares estimated costs with your current balance, while the savings tab tracks your personal savings goal.
- The page, drawers and checklist remain scrollable with touch, the mouse wheel and the keyboard. Native scrollbar tracks are hidden.

## Using the planner

- The itinerary sits in a shared frosted glass panel. Desktop shows five compact day cards, each with previous and next controls for groups of three stops. Smaller screens use day tabs. All 46 stops remain available through the page controls. Select a stop for the full description, **Route** for directions or **Notes** for travel and photography details. Times, providers and costs are estimates. **Copy plan** copies the full itinerary and budget.
- Drag the coloured day headers or their six-dot grips to reorder the board. On touchscreens use the grips. Keyboard users can focus a grip and use the arrow keys, Home to restore that day's position, or Escape to cancel a drag. **Reset layout** restores chronological order.
- Pull **Savings** from the left or **Settings** from the right. Both tabs work with a tap, click or keyboard. Pull the inner edge back to close, select the close button or press Escape.
- The savings tab shows the balance and goal percentage. Enter the **total saved** in KES, then choose Save. The amount replaces the existing balance. Budget fields below it and hotel presets update immediately. The selected hotel affects directions.
- Settings include the birthday, savings goal, weather badge, beach scene and motion preferences. Select a scene to preview it. **Save settings** keeps the selection. The countdown defaults to midnight on 31 March 2027 in Nairobi. Changing this date does not move the itinerary.
- **Checklist** includes booking and packing tasks. Use the chevron on a task to see its details.

## Beach background

Auto uses the Africa/Nairobi time zone even when the device is elsewhere. The morning scene starts at 06:00, the original midday photo at 11:00, dusk at 17:00 and night at 19:00. The four alternate scenes are generated variations of the supplied beach photo.

[Open-Meteo](https://open-meteo.com/) supplies conditions on load, on reconnect and every ten minutes while visible. Rain in Watamu overrides the time-based scene and the rainy image darkens at night. The badge can show another city independently. Select it for the observation time and refresh control. Cached weather is labelled and only readings under two hours old can trigger rain. Without data, the time-based scenes still work.

## Storage and assets

Data stays in localStorage in the current browser and origin. The app continues to use `birthday-gateway-v2` and reads the original `watamu-trip-v1` format. Day order is stored separately as `watamu-agenda-order`.

[Typography](assets/fonts/README.md) is self-hosted. The savings drawer loads its 3D assets on demand. Settings loads scene thumbnails when opened. The custom desktop pointer uses a softened [React Bits Splash Cursor](https://reactbits.dev/animations/splash-cursor) adapted for this app. Browsers with software graphics use a lightweight trail. [Three.js](https://threejs.org/) renders the piggy bank. Browsers without WebGL use a still from the same model. System and app reduced-motion preferences disable animated effects. See `assets/vendor` for licenses.

## Hotel photos

- The [Butah Gardens gallery](https://www.butahgardens.com/) supplies the [pool photograph](https://www.butahgardens.com/wp-content/uploads/2023/12/WhatsApp-Image-2023-12-29-at-12.33.32.jpeg).
- The [Lily Palm Resort listing on Tripadvisor](https://www.tripadvisor.com/Hotel_Review-g661279-d10061097-Reviews-Lily_Palm_Resort-Watamu_Coast_Province.html) supplies the [pool photograph](https://dynamic-media-cdn.tripadvisor.com/media/photo-o/22/9c/9c/55/lily-palm-resort.jpg?h=-1&s=1&w=1200).

These are locally optimized copies for the personal planner. Prices come from the saved plan and may differ from current hotel quotes.

## Build and deployment

`npm run build` creates `dist/` with the static app, optimized fonts, asset licenses and `release.json`. No dependencies need installing. GitHub Actions builds and retains this output, then deploys pushes to `main` with the same FTP action as the existing mystuff.co.ke workflow. Pull requests only build.

Configure repository secrets `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`, and a repository variable or secret `FTP_SERVER_DIR` containing the target directory with a trailing slash. Optional variables `FTP_PROTOCOL` and `FTP_PORT` default to `ftps` and `21`. The workflow uploads only `dist/` and keeps a separate `.birthdays-ftp-state.json`.
