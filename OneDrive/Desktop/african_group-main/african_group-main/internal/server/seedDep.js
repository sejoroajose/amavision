import { faker } from '@faker-js/faker'
import sequelize from './src/config/database.js'
import Department from './src/models/Department.js'

async function seedDepartments(count = 10) {
  try {
    await Department.sync({ alter: true })

    console.log(`Starting to seed ${count} departments...`)

    // Get existing department names to avoid duplicates
    const existingDepartments = await Department.findAll()
    const existingNames = new Set(existingDepartments.map((dept) => dept.name))

    const departments = []
    const usedNames = new Set()

    for (let i = 0; i < count; i++) {
      // Generate a unique department name
      let departmentName
      do {
        // Use more business-focused department names
        departmentName = faker.helpers.arrayElement([
          'Human Resources',
          'Finance',
          'Marketing',
          'Sales',
          'Engineering',
          'Product Development',
          'Customer Support',
          'IT',
          'Operations',
          'Research',
          'Legal',
          'Administration',
          'Public Relations',
          'Quality Assurance',
          'Business Development',
          'Procurement',
        ])

        // Add a unique identifier if we're running out of names
        if (usedNames.size > 10) {
          departmentName += ` ${faker.number.int(1000)}`
        }
      } while (
        existingNames.has(departmentName) ||
        usedNames.has(departmentName)
      )

      // Add to used names set
      usedNames.add(departmentName)

      const department = {
        name: departmentName,
        description: faker.lorem.paragraph(),
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      departments.push(department)
    }

    const createdDepartments = await Department.bulkCreate(departments)
    console.log(`Successfully seeded ${createdDepartments.length} departments`)

    return createdDepartments
  } catch (error) {
    console.error('Error seeding departments:', error)
    throw error
  }
}

if (import.meta.url === import.meta.main) {
  ;(async () => {
    try {
      await seedDepartments()
      console.log('Department seeding completed successfully')
      process.exit(0)
    } catch (error) {
      console.error('Department seeding failed:', error)
      process.exit(1)
    }
  })()
}

try {
  await seedDepartments()
  console.log('Department seeding completed successfully')
  process.exit(0)
} catch (error) {
  console.error('Department seeding failed:', error)
  process.exit(1)
}

export default seedDepartments
