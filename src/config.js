import dotenv from 'dotenv';
dotenv.config();

export const config = {
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',

    stepDelays: {
        acceptRequest: 300,
        bookResource: 400,
        grantAccess: 500,
        completeProcess: 200,
        compensation: 300
    },

    errorRates: {
        step1: 0.1,
        step2: 0.05,
        step3: 0.3,
        step4: 0.05
    },

    health: {
        maxConsecutiveErrorrs: 5,
        errorWindiwMs: 10000
    }
};