import { faker } from '@faker-js/faker'
import { sequelize, User } from './src/models/index.js'

async function seedUsers(count = 5) {
  try {
    const Department = sequelize.models.Department
    let departments = []

    if (Department) {
      departments = await Department.findAll()
      console.log(`Found ${departments.length} departments for user assignment`)
    } else {
      console.log(
        'Department model not found, users will be created without departments'
      )
    }

    const existingUsers = await User.findAll({
      attributes: ['username', 'employeeId'],
    })
    const existingUsernames = new Set(
      existingUsers.map((user) => user.username)
    )
    const existingEmployeeIds = new Set(
      existingUsers.map((user) => user.employeeId).filter(Boolean)
    )

    console.log(
      `Found ${existingUsers.length} existing users, checking for duplicates...`
    )
    console.log(`Starting to seed ${count} users...`)

    // Define department specific prefixes for employee IDs
    const deptPrefixes = {
      1: 'T', // Technology
      2: 'M', // Marketing
      3: 'S', // Sales
      4: 'H', // HR
      5: 'F', // Finance
      6: 'O', // Operations
    }

    // Default prefix if department is unknown
    const defaultPrefix = 'G' // General

    const users = []
    for (let i = 0; i < count; i++) {
      const firstName = faker.person.firstName()
      const lastName = faker.person.lastName()

      let username = faker.internet
        .userName({ firstName, lastName })
        .toLowerCase()
      while (existingUsernames.has(username)) {
        username = `${firstName.toLowerCase()}_${lastName.toLowerCase()}_${faker.number.int(
          999
        )}`
      }
      existingUsernames.add(username)

      let role = 'employee'
      if (i === 0) {
        role = 'admin'
      } else if (i === 1 || i === 2) {
        role = 'manager'
      }

      // Randomly assign department or use null
      const departmentId =
        departments.length > 0
          ? faker.helpers.arrayElement(departments).id
          : null

      // Generate employee ID in AFG-T001 format
      let employeeId
      let idPrefix = defaultPrefix

      // Use department specific prefix if department exists
      if (departmentId && deptPrefixes[departmentId]) {
        idPrefix = deptPrefixes[departmentId]
      }

      // Generate unique employee ID
      do {
        const idNumber = faker.number.int({ min: 1, max: 999 })
        employeeId = `AFG-${idPrefix}${String(idNumber).padStart(3, '0')}`
      } while (existingEmployeeIds.has(employeeId))

      existingEmployeeIds.add(employeeId)

      const password = 'password123'

      const user = {
        username,
        password,
        fullName: `${firstName} ${lastName}`,
        email: faker.internet.email({ firstName, lastName }),
        employeeId,
        role,
        departmentId,
        leaveStatus: faker.datatype.boolean({ probability: 0.1 }), // 10% chance of being on leave
        isActive: true,
        avatar: role === 'admin' ? '/images/admin-avatar.jpg' : null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      users.push(user)
    }

    let successCount = 0
    for (const user of users) {
      try {
        const createdUser = await User.create(user)
        console.log(
          `Created user: ${createdUser.username} (${createdUser.role}) - ID: ${createdUser.employeeId} - Password: password123`
        )
        successCount++
      } catch (error) {
        console.error(
          `Failed to create user ${user.username}: ${error.message}`
        )
      }
    }

    console.log(`Successfully seeded ${successCount} users`)
    return users
  } catch (error) {
    console.error('Error seeding users:', error)
    throw error
  }
}

;(async () => {
  try {
    await seedUsers(5)
    console.log('User seeding completed successfully')
    process.exit(0)
  } catch (error) {
    console.error('User seeding failed:', error)
    process.exit(1)
  }
})()

export default seedUsers
