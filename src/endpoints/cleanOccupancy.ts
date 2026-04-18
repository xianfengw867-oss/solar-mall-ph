import { PayloadHandler } from 'payload'

/**
 * ENDPOINT: /api/inventory/clean-expired-occupancy
 * DESCRIPTION: 物理删除所有已过期的临时占位日志，释放数据库空间。
 */
export const cleanOccupancyHandler: PayloadHandler = async (req) => {
    const { payload } = req
    const now = new Date().toISOString()

    try {
        const deleted = await payload.delete({
            collection: 'inventory-logs',
            where: {
                and: [
                    { changeType: { equals: 'TEMP_OCCUPANCY' } },
                    { expiresAt: { less_than: now } }
                ]
            },
        })

        return Response.json({
            success: true,
            message: `Cleared ${deleted.errors.length === 0 ? 'all' : 'some'} expired occupancy logs.`,
            count: deleted.docs.length
        })
    } catch (err: any) {
        return Response.json({ message: err.message }, { status: 500 })
    }
}