"use strict"

class TaskNotFoundError extends Error {
    constructor() {
        super("Task not found")
        this.name = "TaskNotFoundError"
        this.statusCode = 404
    }
}

class TaskDeletionService {
    constructor({ database, taskDeletionRepository }) {
        if (!database || typeof database.getConnection !== "function") {
            throw new TypeError("TaskDeletionService requires a database connection provider")
        }
        if (!taskDeletionRepository) {
            throw new TypeError("TaskDeletionService requires a task deletion repository")
        }

        this.database = database
        this.repository = taskDeletionRepository
    }

    async permanentlyDelete(taskId, userId) {
        const connection = await this.database.getConnection()
        let transactionStarted = false

        try {
            await connection.beginTransaction()
            transactionStarted = true

            const task = await this.repository.lockTaskForUser(connection, taskId, userId)
            if (!task) throw new TaskNotFoundError()

            await this.repository.deleteTaskNotes(connection, taskId, userId)
            await this.repository.detachTaskNotifications(connection, taskId, userId)

            const affectedRows = await this.repository.deleteTaskForUser(connection, taskId, userId)
            if (affectedRows !== 1) {
                throw new Error("La tâche n'a pas été supprimée. Vérifie qu'elle t'appartient.")
            }

            await connection.commit()
            transactionStarted = false
        } catch (error) {
            if (transactionStarted) {
                try {
                    await connection.rollback()
                } catch (rollbackError) {
                    console.error("[Grindly:Tasks] Permanent delete rollback failed:", rollbackError)
                }
            }
            throw error
        } finally {
            connection.release()
        }
    }
}

module.exports = { TaskDeletionService, TaskNotFoundError }
