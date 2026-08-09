const groupRepository = require('../repositories/group.repository');
const memberRepository = require('../repositories/member.repository');
const AppError = require('../utils/appError');

class MemberService {
  async addMember(groupId, { name, email }) {
    // Check if group exists
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw AppError.notFound(`Group with ID ${groupId} not found`);
    }

    if (!name || typeof name !== 'string' || !name.trim()) {
      throw AppError.badRequest('Member name is required');
    }
    if (!email || typeof email !== 'string' || !email.trim()) {
      throw AppError.badRequest('Member email is required');
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    // Check duplicate by email or name in group
    const existingByEmail = await memberRepository.findByEmailInGroup(groupId, trimmedEmail);
    if (existingByEmail) {
      throw AppError.conflict(`Member with email '${trimmedEmail}' already exists in group ${groupId}`);
    }

    const existingByName = await memberRepository.findByNameInGroup(groupId, trimmedName);
    if (existingByName) {
      throw AppError.conflict(`Member with name '${trimmedName}' already exists in group ${groupId}`);
    }

    return memberRepository.create({
      groupId,
      name: trimmedName,
      email: trimmedEmail
    });
  }

  async getMembersByGroupId(groupId) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw AppError.notFound(`Group with ID ${groupId} not found`);
    }
    return memberRepository.findByGroupId(groupId);
  }

  async deleteMember(groupId, memberId) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw AppError.notFound(`Group with ID ${groupId} not found`);
    }

    const member = await memberRepository.findById(memberId);
    if (!member || parseInt(member.group_id, 10) !== parseInt(groupId, 10)) {
      throw AppError.notFound(`Member with ID ${memberId} not found in group ${groupId}`);
    }

    // Check if deleting this member would make balances inconsistent
    const expenseInvolvementCount = await memberRepository.getMemberExpenseCount(memberId);
    if (expenseInvolvementCount > 0) {
      throw AppError.badRequest(
        `Cannot delete member '${member.name}' because they are involved in existing expenses/balances in this group`
      );
    }

    await memberRepository.delete(memberId);
    return { memberId: parseInt(memberId, 10), message: 'Member deleted successfully' };
  }
}

module.exports = new MemberService();
