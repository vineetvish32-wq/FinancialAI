const calculateCosineSimilarity = (vectorA, vectorB) => {
  if (!Array.isArray(vectorA) || !Array.isArray(vectorB)) {
    throw new Error("Both inputs must be arrays");
  }

  if (vectorA.length === 0 || vectorA.length !== vectorB.length) {
    throw new Error("Vectors must have the same non-zero length");
  }

  if (
    !vectorA.every(Number.isFinite) ||
    !vectorB.every(Number.isFinite)
  ) {
    throw new Error("Vectors must contain only finite numbers");
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];
    magnitudeA += vectorA[i] ** 2;
    magnitudeB += vectorB[i] ** 2;
  }

  if (magnitudeA === 0 || magnitudeB === 0) {
    throw new Error("Zero-magnitude vectors cannot be compared");
  }

  return (
    dotProduct /
    (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB))
  );
};

module.exports = { calculateCosineSimilarity };
