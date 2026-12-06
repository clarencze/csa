/* =====================================================
   BYTE'S DIALOGUE
   Everything the mascot says. Edit text freely.
   ===================================================== */

// Random lines Byte says when clicked
const mascotMessages = [
  "Hi. I'm Byte. I supervise the bugs.",
  "The projects are that way. Probably.",
  "Everything works on my machine.",
  "I run on one pixel of optimism.",
  "You found the smallest engineer here.",
  "Current status: pretending this is a feature.",
];

// Lines Byte says after being dragged
const mascotDragMessages = [
  "Whoa—new coordinates!",
  "Careful, I'm not a desktop icon.",
  "This was not in my job description.",
  "Deploying me somewhere else?",
  "I can walk, you know.",
  "Okay, okay—I'm moving!",
];

// Lines Byte says when you scroll into each section (keys = section ids)
const mascotSectionMessages = {
  hero: "Welcome! Clarence made me work the reception desk.",
  about: "This is the human behind the code. I'm clearly the management.",
  skills: "A suspicious number of tools. I only have two feet.",
  projects: "These projects survived debugging. Mostly.",
  experience: "Experience: where bugs become lessons.",
  contact: "You made it! Say hello; I approve this message.",
};

// Hover a project dot / project card -> Byte says this (same order as projects.js)
const projectMascotMessages = [
  "The DSP simulator turns noisy signals into something humans can read. FFTs included.",
  "ESP32-CAM, sensors, and YOLO—this one watches the room and reports back.",
  "CPU schedulers competing for attention. Round Robin keeps the peace around here.",
  "Gaussian elimination without filling a notebook with crossed-out matrices. Efficient.",
];

// Hover a tech badge -> Byte says this (keys must match the badge text exactly)
const technologyMascotMessages = {
  Python: "Python: excellent for making complicated ideas look suspiciously simple.",
  Java: "Java brings structure, portability, and a respectable amount of boilerplate.",
  "C++": "C++: fast, powerful, and always one pointer away from an adventure.",
  JavaScript: "JavaScript makes this page interactive—including me. You're welcome.",
  PHP: "PHP still runs a huge part of the web. Quietly dependable.",
  HTML: "HTML is the skeleton. Every interface needs good bones.",
  CSS: "CSS is why I look like a robot instead of a pile of rectangles.",
  React: "React is useful when the interface has lots of reusable, changing parts.",
  "Vue.js": "Vue keeps reactive interfaces approachable and pleasantly organized.",
  Django: "Django handles the serious backend work while Python keeps it readable.",
  "REST API": "REST APIs let the frontend and backend exchange neatly labeled packages.",
  MySQL: "MySQL: dependable relational storage for structured application data.",
  PostgreSQL: "PostgreSQL is the database you call when the queries start getting ambitious.",
  SQLite: "SQLite fits an entire database into one file. Tiny, but capable.",
  Firebase: "Firebase is handy when an app needs realtime data without a large backend.",
  Git: "Git remembers every coding decision—even the ones we would rather forget.",
  GitHub: "GitHub is where the code lives when it leaves Clarence's machine.",
  "VS Code": "VS Code: Clarence's workshop. I mostly supervise from the corner.",
  Docker: "Docker puts the app and its dependencies into the same predictable box.",
  XAMPP: "XAMPP makes local PHP development quick to spin up and test.",
  Arduino: "Arduino is where software starts moving real hardware.",
  ESP32: "ESP32 brings Wi-Fi, Bluetooth, and embedded control onto one tiny board.",
  PyQt6: "PyQt6 gives Python projects a proper desktop interface.",
  NumPy: "NumPy does the heavy numerical lifting behind all those signal calculations.",
  YoloV8: "YOLOv8 spots objects in real time. I have asked it to recognize bugs.",
};
