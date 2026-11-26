const classifyEventTiming = (eventDate, periodStart, periodEnd) => {
  const eventTime = new Date(eventDate).getTime();
  const startTime = new Date(periodStart).getTime();
  const endTime = new Date(periodEnd).getTime();

  if (
    !Number.isFinite(eventTime) ||
    !Number.isFinite(startTime) ||
    !Number.isFinite(endTime) ||
    startTime > endTime
  ) {
    return {
      timingClassification: "unknown",
      isWithinInvestigationPeriod: null,
    };
  }

  if (eventTime < startTime) {
    return {
      timingClassification: "before_investigation",
      isWithinInvestigationPeriod: false,
    };
  }

  if (eventTime > endTime) {
    return {
      timingClassification: "after_investigation",
      isWithinInvestigationPeriod: false,
    };
  }

  return {
    timingClassification: "within_investigation",
    isWithinInvestigationPeriod: true,
  };
};

const buildFinalInvestigationEvidence = (
  evidence,
  correlatedEvents
) => {
  if (!evidence || typeof evidence !== "object") {
    throw new Error("Valid market evidence is required");
  }

  if (!Array.isArray(correlatedEvents)) {
    throw new Error("Correlated events must be an array");
  }

  const periodStart = evidence.periodStart;
  const periodEnd = evidence.periodEnd;

  const sanitizedEvents = correlatedEvents.map((item) => {
    const sourceEvent = item?.event ?? item;

    if (!sourceEvent || typeof sourceEvent !== "object") {
      throw new Error("Invalid correlated event received");
    }

    const event =
      typeof sourceEvent.toObject === "function"
        ? sourceEvent.toObject()
        : { ...sourceEvent };

    const {
      _id,
      __v,
      createdAt,
      updatedAt,
      embedding,
      ...eventWithoutMetadata
    } = event;

    const timing = classifyEventTiming(
      eventWithoutMetadata.eventDate,
      periodStart,
      periodEnd
    );

    if (item?.event) {
      return {
        ...item,
        event: {
          ...eventWithoutMetadata,
          ...timing,
        },
      };
    }

    return {
      ...eventWithoutMetadata,
      ...timing,
    };
  });

  return {
    marketEvidence: evidence,
    correlatedEvents: sanitizedEvents,
  };
};

module.exports = {
  buildFinalInvestigationEvidence,
  classifyEventTiming,
};
