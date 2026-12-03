window.portfolioStudies = {
  "control": [
  {
    "label": "Robot Model",
    "title": "What are we controlling?",
    "text": "The simulated manipulator has two links and two rotary joints. As each joint follows its sinusoidal reference, motion at one joint changes the torque required at the other.",
    "view": "ctc-robot-controlled.png",
    "alt": "RVIZ / TWO-LINK ROBOT CONFIGURATIONS",
    "file": "anatomy-review/ctc-workflow-horizontal.png",
    "caption": "Inspect full flowchart ↗",
    "evidenceAlt": "CTC control algorithm"
  },
  {
    "label": "Controller",
    "title": "How does the robot follow the reference?",
    "text": "The controller uses the dynamic model to compensate for inertia, Coriolis effects and gravity. Position and velocity feedback correct tracking errors, with Kp = 60 and Kd = 15 for both joints.",
    "view": "anatomy-review/ctc-control-strategy.png",
    "alt": "Control strategy / Computed Torque Control (CTC)",
    "file": "ctc-ctc-equations.png",
    "caption": "Inspect the original controller equations"
  },
  {
    "label": "Tracking Response",
    "title": "Did the robot follow the desired motion?",
    "text": "ROS recorded position and velocity for both joints. The four traces show the periodic response and how each joint slows and reverses as its position reaches an extreme.",
    "view": "anatomy-review/ctc-tracking-response-matplot.png",
    "alt": "ROS / position and velocity of both joints",
    "file": "ctc-python-ctc-script.png",
    "caption": "Python / desired joint trajectories"
  },
  {
    "label": "Performance",
    "title": "How accurately did the system track?",
    "text": "The phase plot pairs each joint’s position with its velocity. With the selected gains, mean tracking error was 0.0260 rad for Joint 1 and 0.0139 rad for Joint 2.",
    "view": "ctc-joint-tracking.png",
    "alt": "Phase space / Joint 1 in red, Joint 2 in cyan",
    "file": "ctc-comparison-table.png",
    "caption": "Mean tracking error by test condition"
  }
],
  "learning": [
  {
    "label": "Dataset",
    "title": "Four signs. One training dataset.",
    "text": "Folder labels assigned each photograph to a letter. Rotation, translation and scaling varied the images supplied to AlexNet during training.",
    "view": "media/sign-classification-4.png",
    "alt": "Dataset / class B photographs",
    "file": "anatomy-review/sign-augmentation.png",
    "caption": "MATLAB / augmentation settings"
  },
  {
    "label": "Training",
    "title": "Adapting AlexNet to recognize four hand signs.",
    "text": "AlexNet takes 227 × 227 images. Its final fully connected and classification layers were replaced for the four sign classes, then trained with stochastic gradient descent with momentum.",
    "view": "anatomy-review/sign-training-log-en.png",
    "alt": "MATLAB / training log and class counts",
    "file": "anatomy-review/sign-transfer.png",
    "caption": "AlexNet / replacement output layers"
  },
  {
    "label": "Classification",
    "title": "Which sign did AlexNet recognize?",
    "text": "AlexNet scored the test photograph against four signs. The highest point on the MATLAB plot identifies the predicted class.",
    "view": "anatomy-review/sign-b.png",
    "alt": "Test photograph / predicted B",
    "file": "anatomy-review/sign-a.png",
    "caption": "Second test photograph / predicted A"
  },
  {
    "label": "Inference",
    "title": "Testing the saved classifier on new photographs.",
    "text": "After reloading miRed_ABCD.mat, MATLAB returned C for the curved hand and D for the raised finger. Select either photograph to inspect its recorded result.",
    "view": "anatomy-review/sign-c.png",
    "alt": "Saved network / predicted C",
    "file": "anatomy-review/sign-d.png",
    "caption": "Saved network / predicted D"
  }
],
  "tractor": [
    {
      "label": "Vehicle",
      "title": "Integrate sensing and actuation.",
      "text": "The scale vehicle uses an STM32 controller, motor and encoder feedback, inertial sensing, ultrasonic obstacle detection and Bluetooth communication.",
      "view": "project-scale-tractor.png",
      "alt": "Scale tractor prototype",
      "file": "media/scale-tractor-3.png",
      "caption": "Hardware architecture"
    },
    {
      "label": "Speed loop",
      "title": "Regulate speed with feedback.",
      "text": "Encoder measurements feed a PID speed controller. The team reported smooth tracking during acceleration and deceleration tests.",
      "view": "media/scale-tractor-4.png",
      "alt": "Speed control and motion profile",
      "file": "media/scale-tractor-5.png",
      "caption": "Supporting speed-control record"
    },
    {
      "label": "Navigation",
      "title": "Check heading and obstacle response.",
      "text": "Steering feedback supported straight-line travel with residual offset. The vehicle stopped when obstacles entered the configured range.",
      "view": "media/scale-tractor-9.png",
      "alt": "Autonomous navigation work",
      "file": "media/scale-tractor-7.png",
      "caption": "Heading estimation and steering"
    }
  ],
  "cutting": [
    {
      "label": "Mechanism",
      "title": "Drive a scissor cutting mechanism.",
      "text": "The proposed attachment for a John Deere 512 front loader uses four hydraulic pistons. The project produced a CAD assembly and design risk assessment.",
      "view": "project-hydraulic-cutting.png",
      "alt": "Hydraulic attachment assembly",
      "file": "media/hydraulic-attachment-3.png",
      "caption": "Component functions"
    },
    {
      "label": "Blade materials",
      "title": "Compare strength and cost.",
      "text": "The team compared quenched and tempered AISI 9260 and AISI 1080 steels using material-selection charts.",
      "view": "media/hydraulic-attachment-8.png",
      "alt": "Blade material comparison",
      "file": "media/hydraulic-attachment-9.png",
      "caption": "Supporting selection chart"
    },
    {
      "label": "Fabrication",
      "title": "Evaluate the manufacturing route.",
      "text": "Process diagrams and a preliminary cost model supported the proposal. Structural calculations, mounting verification and prototype tests were identified as next steps.",
      "view": "media/hydraulic-attachment-15.png",
      "alt": "Manufacturing process plan",
      "file": "media/hydraulic-attachment-16.png",
      "caption": "Preliminary cost analysis"
    }
  ],
  "climate": [
    {
        "label": "Heater Assembly",
        "title": "From a Scale Tractor to a Climate-Control Prototype.",
        "text": "In this scale tractor, a heater warms the engine compartment. A fan carries heat into the cab, where a temperature sensor provides feedback to the analog controller."
    },
    {
        "label": "Analog Control",
        "title": "How does the fan switch?",
        "text": "The circuit conditions cab-temperature feedback. Comparator hysteresis sets the fan switching thresholds."
    },
    {
        "label": "Thermal Response",
        "title": "Understanding the Heating Response.",
        "text": "The model predicts how cab temperature rises over time. As the curve levels off, its steady temperature helps assess the heating concept."
    }
]
};
