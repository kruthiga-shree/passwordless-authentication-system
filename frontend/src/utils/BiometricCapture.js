/**
 * Biometric Capture Utility
 * Captures typing patterns, mouse movements, and typing pauses
 */

export class BiometricCapture {
  constructor() {
    this.keyTimings = [];
    this.mouseData = [];
    this.startTime = null;
    this.lastKeyTime = null;
    this.isCapturing = false;
  }

  start() {
    this.isCapturing = true;
    this.keyTimings = [];
    this.mouseData = [];
    this.startTime = Date.now();
    this.lastKeyTime = Date.now();
  }

  stop() {
    this.isCapturing = false;
    return this.getProfile();
  }

  /**
   * Capture keyboard events
   */
  captureKeyDown = (event) => {
    if (!this.isCapturing) return;

    const key = event.key;
    
    // Skip control keys and non-printable characters
    const controlKeys = ['Backspace', 'Delete', 'Enter', 'Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock'];
    if (controlKeys.includes(key) || key.length > 1) {
      return;
    }

    const currentTime = Date.now();
    const timeSinceLastKey = currentTime - this.lastKeyTime;

    // Get key characteristics
    const isShift = event.shiftKey;
    const isCtrl = event.ctrlKey;

    this.keyTimings.push({
      key,
      timestamp: currentTime,
      timeSinceLast: timeSinceLastKey,
      shiftPressed: isShift,
      ctrlPressed: isCtrl,
      duration: 0, // Will be updated on keyup
      keyIndex: this.keyTimings.length,
    });

    this.lastKeyTime = currentTime;
  };

  captureKeyUp = (event) => {
    if (!this.isCapturing || this.keyTimings.length === 0) return;

    const currentTime = Date.now();
    const lastKeyTiming = this.keyTimings[this.keyTimings.length - 1];

    // Update the most recent key's duration
    lastKeyTiming.duration = currentTime - lastKeyTiming.timestamp;
  };

  /**
   * Capture mouse movements and patterns
   */
  captureMouseMove = (event) => {
    if (!this.isCapturing) return;

    const currentTime = Date.now();

    this.mouseData.push({
      x: event.clientX,
      y: event.clientY,
      timestamp: currentTime,
      type: "move",
    });
  };

  captureMouseDown = (event) => {
    if (!this.isCapturing) return;

    this.mouseData.push({
      x: event.clientX,
      y: event.clientY,
      timestamp: Date.now(),
      type: "down",
      button: event.button,
    });
  };

  captureMouseUp = (event) => {
    if (!this.isCapturing) return;

    this.mouseData.push({
      x: event.clientX,
      y: event.clientY,
      timestamp: Date.now(),
      type: "up",
      button: event.button,
    });
  };

  /**
   * Calculate biometric profile from captured data
   */
  getProfile() {
    const keyboardMetrics = this.calculateKeyboardMetrics();
    const mouseMetrics = this.calculateMouseMetrics();

    return {
      keyboard: keyboardMetrics,
      mouse: mouseMetrics,
      timestamp: new Date().toISOString(),
      totalSamples: this.keyTimings.length + this.mouseData.length,
    };
  }

  /**
   * Calculate typing speed, pauses, and patterns
   */
  calculateKeyboardMetrics() {
    if (this.keyTimings.length === 0) {
      return {
        averageInterKeyDelay: 0,
        maxPause: 0,
        minPause: 0,
        typingSpeed: 0,
        pausePattern: [],
        keySequence: "",
        pressPoints: [],
      };
    }

    const delays = this.keyTimings
      .slice(1)
      .map((kt) => kt.timeSinceLast)
      .filter((d) => d > 0);

    const pauseThreshold = 500; // 500ms = significant pause
    const pausePattern = delays.map((d) => (d > pauseThreshold ? "pause" : "normal"));

    const averageDelay =
      delays.length > 0 ? delays.reduce((a, b) => a + b, 0) / delays.length : 0;

    // Calculate WPM (assuming average word is 5 chars)
    const totalDuration = this.keyTimings[this.keyTimings.length - 1].timestamp - this.keyTimings[0].timestamp;
    const totalChars = this.keyTimings.length;
    const typingSpeed = totalDuration > 0 ? (totalChars / 5 / (totalDuration / 60000)).toFixed(2) : 0;

    // Key press duration patterns
    const pressPoints = this.keyTimings.map((kt) => ({
      key: kt.key,
      duration: kt.duration,
      delay: kt.timeSinceLast,
    }));

    return {
      averageInterKeyDelay: Math.round(averageDelay),
      maxPause: Math.max(...delays),
      minPause: Math.min(...delays),
      typingSpeed,
      pausePattern,
      keySequence: this.keyTimings.map((k) => k.key).join(""),
      pressPoints,
      sampleSize: this.keyTimings.length,
    };
  }

  /**
   * Calculate mouse movement patterns, velocity, acceleration
   */
  calculateMouseMetrics() {
    if (this.mouseData.length < 2) {
      return {
        averageVelocity: 0,
        maxVelocity: 0,
        accelerationPattern: [],
        clickFrequency: 0,
        movementRange: { minX: 0, maxX: 0, minY: 0, maxY: 0 },
        sampleSize: 0,
      };
    }

    const movements = [];
    let prevData = this.mouseData[0];

    for (let i = 1; i < this.mouseData.length; i++) {
      const currentData = this.mouseData[i];
      const timeDiff = currentData.timestamp - prevData.timestamp;

      if (timeDiff > 0 && currentData.type === "move") {
        const distance = Math.sqrt(
          Math.pow(currentData.x - prevData.x, 2) +
            Math.pow(currentData.y - prevData.y, 2)
        );
        const velocity = (distance / timeDiff) * 1000; // pixels per second

        movements.push({
          distance,
          velocity,
          angle: Math.atan2(
            currentData.y - prevData.y,
            currentData.x - prevData.x
          ),
          timestamp: currentData.timestamp,
        });
      }

      prevData = currentData;
    }

    // Calculate accelerations
    const accelerations = [];
    for (let i = 1; i < movements.length; i++) {
      const accel =
        movements[i].velocity - movements[i - 1].velocity;
      accelerations.push(accel);
    }

    const velocities = movements.map((m) => m.velocity);
    const avgVelocity =
      velocities.length > 0
        ? velocities.reduce((a, b) => a + b, 0) / velocities.length
        : 0;

    // Count clicks
    const clicks = this.mouseData.filter((md) => md.type === "down").length;

    // Movement range
    const xCoordinates = this.mouseData.map((md) => md.x);
    const yCoordinates = this.mouseData.map((md) => md.y);

    return {
      averageVelocity: Math.round(avgVelocity),
      maxVelocity: Math.round(Math.max(...velocities)),
      accelerationPattern: accelerations.map((a) => Math.round(a)),
      clickFrequency: clicks,
      movementRange: {
        minX: Math.min(...xCoordinates),
        maxX: Math.max(...xCoordinates),
        minY: Math.min(...yCoordinates),
        maxY: Math.max(...yCoordinates),
      },
      sampleSize: this.mouseData.length,
    };
  }
}

export default BiometricCapture;
