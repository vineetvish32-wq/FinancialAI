const swaggerJsdoc = require("swagger-jsdoc");

const swaggerDefinition = {
    openapi: "3.0.0",
    info: {
        title: "FinancialAI API",
        version: "1.0.0",
        description:
            "API documentation for the FinancialAI Crypto and Commodity Market Intelligence system",
    },
    servers: [
        {
            url: "http://localhost:5000",
        },
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
            },
        },
    },
};

const options = {
    definition: swaggerDefinition,
    apis: ["./src/routes/*.js"],
    failOnErrors: true,
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
