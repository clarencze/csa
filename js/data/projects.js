/* =====================================================
   PROJECT DATA
   Add / edit / reorder projects here. Images live in assets/img/.
   ===================================================== */

const projects = [
  {
    index: "01 / 04",
    title: "Digital Signal Processing Simulator",
    desc: "A real-time signal processing and visualization tool simulating analog and digital systems. Implements oscilloscope-style wave rendering with digital filter analysis (Butterworth, Chebyshev), Fourier Transform techniques (DFT/FFT), windowing functions, Z-transform concepts, and audio/image signal processing workflows for frequency-domain exploration.",
    lang: ["Python", "PyQt6", "NumPy"],
    interface: "Interactive GUI",
    devices: "Desktop Application",
    images: [
      {
        src: "assets/img/dsp.png",
        label: "DSP",
      },
      {
        src: "assets/img/dsp-2.png",
        label: "DSP",
      },
      {
        src: "assets/img/dsp-3.png",
        label: "DSP",
      },
                {
        src: "assets/img/dsp-4.png",
        label: "DSP",
      }
    ]
  },
  {
    index: "02 / 04",
    title: "ESP32-CAM Remote Health Monitor",
    desc: "An embedded IoT system capable of real-time video transmission and environmental monitoring, integrating thermal readings, power consumption metrics, and network transmission performance tracking. Implements computer vision-based person detection using YOLO, triggering system initialization and data streaming upon detection events.",
    lang: ["C++", "Python", "YoloV8"],
    interface: "Interactive Touch Display",
    devices: "ESP32-CAM",
    images: [
      {
        src: "assets/img/espcam.JPG",
        label: "ESP Health",
      },
      {
        src: "assets/img/esp-2.png",
        label: "ESP Health",
      }
    ]
  },
  {
    index: "03 / 04",
    title: "OS Scheduler & Memory Visualizer",
    desc: "Developed an interactive Operating System simulator that demonstrates CPU scheduling and page replacement algorithms through real-time visualizations. Supports FCFS, SJF, Priority, Round Robin, FIFO, LRU, and Optimal algorithms, enabling users to analyze execution flow, waiting times, turnaround times, and memory management behavior.",
    lang: ["HTML", "CSS", "JavaScript"],
    interface: "Interactive Algorithm Visualizer",
    devices: "Web Application",
    github: "https://github.com/clarencze/OS-VISUALIZER",
    live: "https://osvisualizer.onrender.com/",
    images: [
      {
        src: "assets/img/osv.png",
        label: "OS Simulator",
      }
    ]
  },
        {
    index: "04 / 04",
    title: "Numerical Methods Engine",
    desc: "A computational tool for solving and analyzing systems of linear equations and numerical methods. Implements Cramer’s Rule, Gaussian Elimination, Gauss-Jordan Elimination, and LU Decomposition, with step-by-step solutions and result validation for educational and problem-solving purposes.",
    lang: ["HTML", "CSS", "JavaScript"],
    interface: "Interactive Problem Solver",
    devices: "Web Application",
    github: "https://github.com/Jviscoding/Numerical-Method",
    live: "https://numerical-method.pages.dev/",
    images: [
      {
        src: "assets/img/num.png",
        label: "Numerical Methods",
      }
    ]
  }
];
