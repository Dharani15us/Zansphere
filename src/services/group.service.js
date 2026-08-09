const groupRepository = require('../repositories/group.repository');
const memberRepository = require('../repositories/member.repository');
const AppError = require('../utils/appError');

class GroupService {
  async createGroup({ name, description }) {
    if (!name || typeof name !== 'string' || !name.trim()) {
      throw AppError.badRequest('Group name is required');
    }
    return groupRepository.create({ name: name.trim(), description });
  }

  async getGroupById(id) {
    const group = await groupRepository.findById(id);
    if (!group) {
      throw AppError.notFound(`Group with ID ${id} not found`);
    }
    const members = await memberRepository.findByGroupId(id);
    return {
      ...group,
      members
    };
  }

  async updateGroup(id, { name, description }) {
    const existingGroup = await groupRepository.findById(id);
    if (!existingGroup) {
      throw AppError.notFound(`Group with ID ${id} not found`);
    }

    const updatedName = name !== undefined ? name.trim() : existingGroup.name;
    if (!updatedName) {
      throw AppError.badRequest('Group name cannot be empty');
    }

    const updatedDesc = description !== undefined ? description : existingGroup.description;
    return groupRepository.update(id, { name: updatedName, description: updatedDesc });
  }

  async deleteGroup(id) {
    const existingGroup = await groupRepository.findById(id);
    if (!existingGroup) {
      throw AppError.notFound(`Group with ID ${id} not found`);
    }
    await groupRepository.delete(id);
    return { id, message: 'Group deleted successfully' };
  }

  async getAllGroups() {
    return groupRepository.findAll();
  }
}

module.exports = new GroupService();
