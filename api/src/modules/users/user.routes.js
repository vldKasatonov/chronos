const Router = require('express').Router;
const userController = require('./user.controller');
const router = new Router();

router.get('/activate/:token', userController.activate);

module.exports = router;