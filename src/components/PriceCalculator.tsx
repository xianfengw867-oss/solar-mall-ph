'use client'
import React, { useCallback } from 'react'
import { useFormFields, useField } from '@payloadcms/ui'

export const PriceCalculator: React.FC<{ path: string }> = ({ path }) => {
    // 获取同级字段的值（RMB 和 汇率）
    const costRMB = useFormFields(([fields]) => fields['pricingCalculator.costRMB'] ?.value as number)
    const exchangeRate = useFormFields(([fields]) => fields['pricingCalculator.exchangeRate'] ?.value as number)

    // 获取建议售价字段的操作权限
    const { setValue, value } = useField<number>({ path })

    // 只要 RMB 或 汇率变了，就立刻计算
    React.useEffect(() => {
        if (costRMB && exchangeRate) {
            const calculated = Number((costRMB * exchangeRate).toFixed(2))
            if (calculated !== value) {
                setValue(calculated)
            }
        }
    }, [costRMB, exchangeRate, setValue, value])

    return (
        <div>
            <label className="field-label">建议售价 (PHP - 实时计算)</label>
            <div style={{
                padding: '10px',
                backgroundColor: '#f3f3f3',
                borderRadius: '4px',
                border: '1px solid #ddd',
                fontSize: '1.1rem',
                fontWeight: 'bold',
                color: '#000'
            }}>
                ₱ {value || 0}
            </div>
        </div>
    )
}