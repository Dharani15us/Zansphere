const memberService = require('../services/member.service');
const { sendSuccess } = require('../utils/responseHandler');

class MemberController {
  async addMember(req, res, next) {
    try {
      const member = await memberService.addMember(req.params.id, req.body);
      return sendSuccess(res, member, 201);
    } catch (error) {
      next(error);
    }
  }

  async getMembers(req, res, next) {
    try {
      const members = await memberService.getMembersByGroupId(req.params.id);
      return sendSuccess(res, members, 200);
    } catch (error) {
      next(error);
    }
  }

  async deleteMember(req, res, next) {
    try {
      const result = await memberService.deleteMember(req.params.id, req.params.memberId);
      return sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new MemberController();
