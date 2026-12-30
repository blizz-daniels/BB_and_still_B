# West Island storm and handling
The shared tyre model now uses 1.21 dry grass friction and 1.10 asphalt for ordinary cars. Tall chassis retain the previous road coefficient. Rain reduces grass by up to 32 percent. Asphalt in the West Island simulation uses accumulated road water, reducing grip by up to 17 percent. This is a game handling choice. Each tyre samples its own surface.

The service brake builds entry assistance over 0.14 seconds with steering centred. Subsequent steering uses extra front lock, additional contact force allowance, reduced rear lateral force and bounded yaw assistance. A 7–15 m/s speed ramp, wheel support, inclination, mass, damage and slip limit the response. Handbrake, reverse and motorcycles do not use the entry boost. No velocity or transform override in normal driving.

A 100 km/h sedan fixture brakes straight for 12 ticks then steers for 54 ticks at 60 Hz. Absolute accumulated yaw changed from 18.91 to 23.03 degrees on asphalt and from 8.87 to 24.03 degrees on dry grass. Peak sideslip was 6.31 and 6.03 degrees respectively. The steering-only control and 90-tick recovery are regression tested. These are software measurements.

Weather is a six-minute repeating cycle with manual overrides and save support. Local rain, tyre spray, trails, animated puddles and wind-driven paper use fixed pools. Puddles use a view-dependent highlight and procedural ripples. Water depth is shared, not a fluid simulation. Traffic uses estimated rear axle positions. The player's spray comes from actual ground contacts. Wind moves lightweight scenery and rain, without changing car handling.

For a stepped capture use WEST_CHROMIUM=/path/to/chrome WEST_FRAMES=/tmp/film TOUCH=1 node scripts/capture-citizens.mjs weather 880. The fixture places the sedan on the approach at 79 km/h, then uses driving inputs in Storm. This is not a device frame-rate benchmark.
