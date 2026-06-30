/**
 * Biometric Analysis Module
 * Compares captured biometric profiles with enrolled profiles
 */

class BiometricAnalyzer {
  /**
   * Calculate similarity between two keyboard profiles
   * Returns a score between 0 and 100
   */
  static compareKeyboardProfiles(enrolledProfile, capturedProfile) {
    if (!enrolledProfile || !capturedProfile) return 0;

    let score = 100;
    const penalties = [];

    try {
      // Guard against empty/invalid profiles
      if (!enrolledProfile.keySequence || enrolledProfile.keySequence.length === 0) {
        return 0;
      }
      if (!capturedProfile.keySequence || capturedProfile.keySequence.length === 0) {
        return 0;
      }

      // 1. Compare average inter-key delay (weight: 25%)
      const enrolledDelay = enrolledProfile.averageInterKeyDelay || 0;
      const capturedDelay = capturedProfile.averageInterKeyDelay || 0;
      
      let delayPenalty = 0;
      if (enrolledDelay > 0) {
        const delayDiff = Math.abs(enrolledDelay - capturedDelay);
        const delayDeviation = (delayDiff / enrolledDelay) * 100;
        delayPenalty = Math.min(delayDeviation * 0.25, 25);
      }
      penalties.push({name: "Delay", value: delayPenalty});

      // 2. Compare typing speed (weight: 20%)
      const enrolledSpeed = parseFloat(enrolledProfile.typingSpeed) || 0;
      const capturedSpeed = parseFloat(capturedProfile.typingSpeed) || 0;
      
      let speedPenalty = 0;
      if (enrolledSpeed > 0) {
        const speedDiff = Math.abs(enrolledSpeed - capturedSpeed);
        const speedDeviation = (speedDiff / enrolledSpeed) * 100;
        speedPenalty = Math.min(speedDeviation * 0.20, 20);
      }
      penalties.push({name: "Speed", value: speedPenalty});

      // 3. Compare max pause patterns (weight: 15%)
      const enrolledMaxPause = enrolledProfile.maxPause || 0;
      const capturedMaxPause = capturedProfile.maxPause || 0;
      
      let pausePenalty = 0;
      if (enrolledMaxPause > 0) {
        const pauseDiff = Math.abs(enrolledMaxPause - capturedMaxPause);
        const pauseDeviation = (pauseDiff / enrolledMaxPause) * 100;
        pausePenalty = Math.min(pauseDeviation * 0.15, 15);
      }
      penalties.push({name: "Pause", value: pausePenalty});

      // 4. Compare press point patterns (weight: 20%)
      const pressPointSimilarity = this.comparePressPoints(
        enrolledProfile.pressPoints,
        capturedProfile.pressPoints
      );
      const pressPointPenalty = (1 - pressPointSimilarity) * 20;
      penalties.push({name: "PressPoints", value: pressPointPenalty});

      // 5. Compare key sequence (weight: 20%)
      const keySeqSimilarity = this.compareStrings(
        enrolledProfile.keySequence,
        capturedProfile.keySequence
      );
      const keySeqPenalty = (1 - keySeqSimilarity) * 20;
      penalties.push({name: "KeySequence", value: keySeqPenalty});

      const totalPenalty = penalties.reduce((sum, p) => sum + p.value, 0);
      score = Math.max(0, score - totalPenalty);

    } catch (error) {
      console.error("Error comparing keyboard profiles:", error);
      return 0;
    }

    return {
      score: Math.round(score),
      breakdown: penalties,
    };
  }

  /**
   * Calculate similarity between two mouse profiles
   * Returns a score between 0 and 100
   */
  static compareMouseProfiles(enrolledProfile, capturedProfile) {
    if (!enrolledProfile || !capturedProfile) return 0;

    let score = 100;
    const penalties = [];

    try {
      // Guard against empty/invalid profiles
      if (!enrolledProfile.accelerationPattern || enrolledProfile.accelerationPattern.length === 0) {
        // If no mouse data, just return a passing score for keyboard-based auth
        return { score: 100, breakdown: [{name: "Mouse", value: 0}] };
      }

      // 1. Compare average velocity (weight: 25%)
      const enrolledVelocity = enrolledProfile.averageVelocity || 0;
      const capturedVelocity = capturedProfile.averageVelocity || 0;
      
      let velocityPenalty = 0;
      if (enrolledVelocity > 0) {
        const velocityDiff = Math.abs(enrolledVelocity - capturedVelocity);
        const velocityDeviation = (velocityDiff / enrolledVelocity) * 100;
        velocityPenalty = Math.min(velocityDeviation * 0.25, 25);
      }
      penalties.push({name: "Velocity", value: velocityPenalty});

      // 2. Compare max velocity (weight: 15%)
      const enrolledMaxVel = enrolledProfile.maxVelocity || 0;
      const capturedMaxVel = capturedProfile.maxVelocity || 0;
      
      let maxVelPenalty = 0;
      if (enrolledMaxVel > 0) {
        const maxVelDiff = Math.abs(enrolledMaxVel - capturedMaxVel);
        const maxVelDeviation = (maxVelDiff / enrolledMaxVel) * 100;
        maxVelPenalty = Math.min(maxVelDeviation * 0.15, 15);
      }
      penalties.push({name: "MaxVelocity", value: maxVelPenalty});

      // 3. Compare acceleration patterns (weight: 20%)
      const accelSimilarity = this.compareArrays(
        enrolledProfile.accelerationPattern,
        capturedProfile.accelerationPattern
      );
      const accelPenalty = (1 - accelSimilarity) * 20;
      penalties.push({name: "Acceleration", value: accelPenalty});

      // 4. Compare click frequency (weight: 15%)
      const clickDiff = Math.abs(
        enrolledProfile.clickFrequency - capturedProfile.clickFrequency
      );
      const clickPenalty = Math.min(clickDiff * 5, 15);
      penalties.push({name: "Clicks", value: clickPenalty});

      // 5. Compare movement range (weight: 25%)
      const rangeSimilarity = this.compareMovementRange(
        enrolledProfile.movementRange,
        capturedProfile.movementRange
      );
      const rangePenalty = (1 - rangeSimilarity) * 25;
      penalties.push({name: "Range", value: rangePenalty});

      const totalPenalty = penalties.reduce((sum, p) => sum + p.value, 0);
      score = Math.max(0, score - totalPenalty);

    } catch (error) {
      console.error("Error comparing mouse profiles:", error);
      return 0;
    }

    return {
      score: Math.round(score),
      breakdown: penalties,
    };
  }

  /**
   * Helper: Compare two arrays of numbers for similarity
   */
  static compareArrays(arr1, arr2) {
    if (!arr1 || !arr2 || arr1.length === 0 || arr2.length === 0) return 0;

    const minLength = Math.min(arr1.length, arr2.length);
    let sumDiff = 0;
    let sumValues = 0;

    for (let i = 0; i < minLength; i++) {
      const diff = Math.abs(arr1[i] - arr2[i]);
      const val = Math.abs(arr1[i]) + Math.abs(arr2[i]);
      sumDiff += diff;
      sumValues += val;
    }

    if (sumValues === 0) return 1;
    return 1 - (sumDiff / sumValues) * 0.5;
  }

  /**
   * Helper: Compare press point patterns
   */
  static comparePressPoints(points1, points2) {
    if (!points1 || !points2) return 0;
    if (points1.length === 0 || points2.length === 0) return 0;

    const minLength = Math.min(points1.length, points2.length);
    let similarPoints = 0;

    for (let i = 0; i < minLength; i++) {
      const p1 = points1[i];
      const p2 = points2[i];

      const durationDiff = Math.abs(p1.duration - p2.duration) / Math.max(p1.duration, p2.duration);
      const delayDiff = Math.abs(p1.delay - p2.delay) / Math.max(p1.delay, p2.delay, 1);

      if (durationDiff < 0.3 && delayDiff < 0.3) {
        similarPoints++;
      }
    }

    return similarPoints / minLength;
  }

  /**
   * Helper: Compare string similarity (Levenshtein distance based)
   */
  static compareStrings(str1, str2) {
    if (!str1 || !str2) return 0;

    const distance = this.levenshteinDistance(str1, str2);
    const maxLength = Math.max(str1.length, str2.length);

    return 1 - distance / maxLength;
  }

  /**
   * Helper: Calculate Levenshtein distance
   */
  static levenshteinDistance(str1, str2) {
    const len1 = str1.length;
    const len2 = str2.length;
    const matrix = Array(len1 + 1)
      .fill(null)
      .map(() => Array(len2 + 1).fill(0));

    for (let i = 0; i <= len1; i++) matrix[i][0] = i;
    for (let j = 0; j <= len2; j++) matrix[0][j] = j;

    for (let i = 1; i <= len1; i++) {
      for (let j = 1; j <= len2; j++) {
        const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j - 1] + cost
        );
      }
    }

    return matrix[len1][len2];
  }

  /**
   * Helper: Compare movement ranges
   */
  static compareMovementRange(range1, range2) {
    const width1 = range1.maxX - range1.minX;
    const height1 = range1.maxY - range1.minY;
    const width2 = range2.maxX - range2.minX;
    const height2 = range2.maxY - range2.minY;

    const widthDiff = Math.abs(width1 - width2) / Math.max(width1, width2, 1);
    const heightDiff = Math.abs(height1 - height2) / Math.max(height1, height2, 1);

    return 1 - (widthDiff + heightDiff) / 2;
  }

  /**
   * Overall authentication score
   * Combines keyboard and mouse scores with configurable weights
   */
  static calculateAuthScore(keyboardScore, mouseScore, weights = { keyboard: 0.6, mouse: 0.4 }) {
    const keyboardScoreValue = typeof keyboardScore === 'object' ? keyboardScore.score : keyboardScore;
    const mouseScoreValue = typeof mouseScore === 'object' ? mouseScore.score : mouseScore;

    const totalScore =
      keyboardScoreValue * weights.keyboard + mouseScoreValue * weights.mouse;

    return Math.round(totalScore);
  }

  /**
   * Check if authentication is successful based on threshold
   */
  static isAuthenticated(authScore, threshold = 65) {
    return authScore >= threshold;
  }
}

module.exports = BiometricAnalyzer;
