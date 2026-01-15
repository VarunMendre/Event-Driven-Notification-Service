import Joi from 'joi';

export const eventSchema = Joi.object({
    type: Joi.string().required(),
    source: Joi.string().required(),
    action: Joi.string().required(),
    data: Joi.object().optional(),
    deliveryTargets: Joi.array().items(Joi.string().valid('email')).required()
});
