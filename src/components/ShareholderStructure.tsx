import React, { useState, useEffect } from 'react';
import { Table, Spin } from 'antd';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import axios from 'axios';
import './ShareholderStructure.scss';

interface ShareholderData {
    SBER: Array<{
        holder: string;
        share_percent: string;
    }>;
}

interface ProcessedShareholder {
    name: string;
    percent: number;
    color: string;
    key: string;
}

const ShareholderStructure: React.FC = () => {
    const [shareholders, setShareholders] = useState<ProcessedShareholder[]>([]);
    const [currentDate, setCurrentDate] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF', '#FF0080', '#FF0000', '#00FF00', '#0000FF', '#FFFF00'];

    useEffect(() => {
        const date = new Date();
        setCurrentDate(date.toLocaleDateString('ru-RU'));

        const fetchData = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await axios.get<ShareholderData>('https://stage.invest-era.ru/api/shareholders/SBER');
                processData(response.data.SBER);
            } catch (error) {
                console.error('Ошибка при загрузке данных:', error);
                setError('Не удалось загрузить данные. Пожалуйста, попробуйте позже.');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const processData = (data: ShareholderData['SBER']) => {
        const uniqueShareholders: Record<string, number> = {};

        data.forEach((item) => {
            const percent = parseFloat(item.share_percent);
            if (uniqueShareholders[item.holder]) {
                uniqueShareholders[item.holder] += percent;
            } else {
                uniqueShareholders[item.holder] = percent;
            }
        });

        let processedData = Object.keys(uniqueShareholders).map((name, index) => ({
            name,
            percent: uniqueShareholders[name],
            color: COLORS[index % COLORS.length],
            key: `${name}-${index}`
        }));

        // Нормализуем проценты до 100%
        const totalPercent = processedData.reduce((sum, item) => sum + item.percent, 0);

        if (totalPercent !== 100) {
            processedData = processedData.map(item => ({
                ...item,
                percent: Math.round((item.percent / totalPercent) * 100 * 100) / 100
            }));

            // Корректируем разницу для точного достижения 100%
            const newTotalPercent = processedData.reduce((sum, item) => sum + item.percent, 0);
            const diff = 100 - newTotalPercent;

            if (diff !== 0) {
                const largestIndex = processedData.reduce((maxIndex, item, index, arr) =>
                    item.percent > arr[maxIndex].percent ? index : maxIndex, 0);
                processedData[largestIndex].percent = Math.round((processedData[largestIndex].percent + diff) * 100) / 100;
            }
        }

        setShareholders(processedData);
    };

    const columns = [
        {
            title: 'Акционер',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'Доля, %',
            dataIndex: 'percent',
            key: 'percent',
            render: (percent: number) => `${percent}%`,
            sorter: (a: ProcessedShareholder, b: ProcessedShareholder) => a.percent - b.percent,
        },
    ];

    const renderLabel = (entry: ProcessedShareholder) => `${entry.name}: ${entry.percent}%`;

    if (error) {
        return (
            <div className="shareholder-structure">
                <h2>Структура акционеров</h2>
                <div className="error-message">{error}</div>
            </div>
        );
    }

    return (
        <div className="shareholder-structure">
            <h2>Структура акционеров</h2>

            {loading ? (
                <div className="loading">
                    <Spin size="large" />
                    <p>Загрузка данных...</p>
                </div>
            ) : (
                <>
                    <div className="content-wrapper">
                        <div className="chart-container">
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={shareholders}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        label={renderLabel}
                                        outerRadius={80}
                                        fill="#8884d8"
                                        dataKey="percent"
                                    >
                                        {shareholders.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => [`${value}%`, 'Доля']} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="table-container">
                            <Table
                                dataSource={shareholders}
                                columns={columns}
                                pagination={false}
                                rowKey="key"
                                scroll={{ x: true }}
                            />
                        </div>
                    </div>

                    <div className="date-info">Дата: {currentDate}</div>
                </>
            )}
        </div>
    );
};

export default ShareholderStructure;