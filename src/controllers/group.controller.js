const groupService = require('../services/group.service');
const { sendSuccess } = require('../utils/responseHandler');

class GroupController {
  async createGroup(req, res, next) {
    try {
      const group = await groupService.createGroup(req.body);
      return sendSuccess(res, group, 201);
    } catch (error) {
      next(error);
    }
  }

  async getGroupById(req, res, next) {
    try {
      const group = await groupService.getGroupById(req.params.id);
      return sendSuccess(res, group, 200);
    } catch (error) {
      next(error);
    }
  }

  async updateGroup(req, res, next) {
    try {
      const group = await groupService.updateGroup(req.params.id, req.body);
      return sendSuccess(res, group, 200);
    } catch (error) {
      next(error);
    }
  }

  async deleteGroup(req, res, next) {
    try {
      const result = await groupService.deleteGroup(req.params.id);
      return sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  async getAllGroups(req, res, next) {
    try {
      const groups = await groupService.getAllGroups();
      return sendSuccess(res, groups, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new GroupController();
