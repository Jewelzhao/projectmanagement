// 律师工作项目管理系统 JavaScript

// 全局变量
let projects = [];
let filteredProjects = [];

// DOM 元素
const projectForm = document.getElementById('projectForm');
const projectTypeRadios = document.querySelectorAll('input[name="projectType"]');
const subtypeLabel = document.getElementById('subtypeLabel');
const deadlineGroup = document.getElementById('deadlineGroup');
const deadlineInput = document.getElementById('deadline');
const projectTableBody = document.getElementById('projectTableBody');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const clearSearchBtn = document.getElementById('clearSearch');
const typeFilter = document.getElementById('typeFilter');
const projectModal = document.getElementById('projectModal');
const modalDetails = document.getElementById('modalDetails');

// 添加项目模态框元素
const addProjectModal = document.getElementById('addProjectModal');
const addProjectBtn = document.getElementById('addProjectBtn');

// 编辑相关DOM元素
const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');
const editProjectId = document.getElementById('editProjectId');
const editProjectTypeRadios = document.querySelectorAll('input[name="editProjectType"]');
const editSubtypeLabel = document.getElementById('editSubtypeLabel');
const editDeadlineGroup = document.getElementById('editDeadlineGroup');
const editDeadlineInput = document.getElementById('editDeadline');
const editHistory = document.getElementById('editHistory');

// 立案行政事务相关DOM元素
const adminTasksModal = document.getElementById('adminTasksModal');
const adminTasksProjectId = document.getElementById('adminTasksProjectId');
const adminTaskCheckboxes = document.querySelectorAll('.admin-task-checkbox');
const saveAdminTasksBtn = document.getElementById('saveAdminTasksBtn');
const closeAdminTasksBtn = document.getElementById('closeAdminTasksBtn');

// 所有关闭按钮
const closeButtons = document.querySelectorAll('.close');
const cancelEditBtn = document.getElementById('closeEditModal');

// 计算收入统计
function calculateStats() {
    // 过滤出有收入的项目
    const incomeProjects = projects.filter(project => project.projectIncome !== null && !isNaN(project.projectIncome));
    
    // 计算总收入
    const totalIncome = incomeProjects.reduce((sum, project) => sum + project.projectIncome, 0);
    
    // 计算已收项目数
    const incomeProjectCount = incomeProjects.length;
    
    // 计算总收入占签约金额比例
    const totalContractAmount = projects.reduce((sum, project) => sum + project.contractAmount, 0);
    const incomeRatio = totalContractAmount > 0 ? (totalIncome / totalContractAmount) * 100 : 0;
    
    // 更新DOM显示
    document.getElementById('totalIncome').textContent = `¥${totalIncome.toFixed(2)}`;
    document.getElementById('incomeProjectCount').textContent = incomeProjectCount;
    document.getElementById('incomeRatio').textContent = `${incomeRatio.toFixed(1)}%`;
}

// 初始化
function init() {
    // 从本地存储加载项目
    loadProjects();
    
    // 绑定事件监听
    bindEvents();
    
    // 渲染项目列表
    renderProjectList();
    
    // 计算并显示收入统计
    calculateStats();
    
    // 设置默认日期为今天
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('signDate').value = today;
    document.getElementById('deadline').value = today;
}

// 绑定事件监听
function bindEvents() {
    // 添加项目按钮点击事件
    addProjectBtn.addEventListener('click', openAddProjectModal);
    
    // 项目类型切换
    projectTypeRadios.forEach(radio => {
        radio.addEventListener('change', handleProjectTypeChange);
    });
    
    // 表单提交
    projectForm.addEventListener('submit', handleFormSubmit);
    
    // 搜索功能
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
    clearSearchBtn.addEventListener('click', clearSearch);
    
    // 类型筛选
    typeFilter.addEventListener('change', handleTypeFilter);
    
    // 所有模态框关闭按钮
    closeButtons.forEach((btn, index) => {
        btn.addEventListener('click', () => {
            if (index === 0) {
                closeAddProjectModal();
            } else if (index === 1) {
                closeProjectModal();
            } else if (index === 2) {
                closeEditModalFunc();
            }
        });
    });
    
    // 模态框点击外部关闭
    addProjectModal.addEventListener('click', (e) => {
        if (e.target === addProjectModal) {
            closeAddProjectModal();
        }
    });
    
    projectModal.addEventListener('click', (e) => {
        if (e.target === projectModal) {
            closeProjectModal();
        }
    });
    
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) {
            closeEditModalFunc();
        }
    });
    
    // 编辑相关事件
    // 编辑项目类型切换
    editProjectTypeRadios.forEach(radio => {
        radio.addEventListener('change', handleEditProjectTypeChange);
    });
    
    // 编辑表单提交
    editForm.addEventListener('submit', handleEditFormSubmit);
    
    // 编辑模态框关闭按钮
    cancelEditBtn.addEventListener('click', closeEditModalFunc);
    
    // 立案行政事务相关事件
    saveAdminTasksBtn.addEventListener('click', saveAdminTasks);
    closeAdminTasksBtn.addEventListener('click', closeAdminTasksModalFunc);
    
    // 任务勾选事件
    adminTaskCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', handleTaskCheckboxChange);
    });
    
    // ESC键关闭模态框
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (addProjectModal.style.display === 'block') {
                closeAddProjectModal();
            } else if (projectModal.style.display === 'block') {
                closeProjectModal();
            } else if (editModal.style.display === 'block') {
                closeEditModalFunc();
            } else if (adminTasksModal.style.display === 'block') {
                closeAdminTasksModalFunc();
            }
        }
    });
    
    // 立案行政事务模态框关闭按钮
    closeButtons.forEach((btn, index) => {
        btn.addEventListener('click', () => {
            if (index === 3) {
                closeAdminTasksModalFunc();
            }
        });
    });
    
    // 立案行政事务模态框点击外部关闭
    adminTasksModal.addEventListener('click', (e) => {
        if (e.target === adminTasksModal) {
            closeAdminTasksModalFunc();
        }
    });
}

// 处理项目类型切换
function handleProjectTypeChange() {
    const selectedType = document.querySelector('input[name="projectType"]:checked').value;
    
    if (selectedType === 'litigation') {
        // 诉讼类型：隐藏到期时间，标签显示"案由"
        subtypeLabel.textContent = '案由';
        deadlineGroup.classList.add('hidden');
        deadlineInput.removeAttribute('required');
        deadlineInput.value = '';
    } else {
        // 专项类型：显示到期时间，标签显示"自由填写"
        subtypeLabel.textContent = '自由填写';
        deadlineGroup.classList.remove('hidden');
        deadlineInput.setAttribute('required', 'required');
    }
}

// 打开添加项目模态框
function openAddProjectModal() {
    // 重置表单
    projectForm.reset();
    
    // 重置项目类型相关设置
    handleProjectTypeChange();
    
    // 设置默认日期为今天
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('signDate').value = today;
    document.getElementById('deadline').value = today;
    
    // 显示模态框
    addProjectModal.style.display = 'block';
}

// 关闭添加项目模态框
function closeAddProjectModal() {
    addProjectModal.style.display = 'none';
}

// 处理表单提交
function handleFormSubmit(e) {
    e.preventDefault();
    
    // 获取表单数据
    const formData = new FormData(projectForm);
    const now = new Date().toLocaleString();
    const project = {
        id: Date.now().toString(),
        type: formData.get('projectType'),
        subtype: formData.get('projectSubtype'),
        clientName: formData.get('clientName'),
        signDate: formData.get('signDate'),
        deadline: formData.get('deadline') || '',
        servicePerson: formData.get('servicePerson'),
        contractAmount: parseFloat(formData.get('contractAmount')),
        projectIncome: formData.get('projectIncome') ? parseFloat(formData.get('projectIncome')) : null,
        followUp: '', // 初始化为空，可在编辑时添加
        summary: '', // 初始化为空，可在编辑时添加
        status: 'active', // 默认项目状态为活跃
        createdAt: now,
        updatedAt: now,
        editHistory: [{
            date: now,
            action: '项目创建',
            details: '初始创建项目'
        }],
        // 初始化行政事务
        adminTasks: {
            conflictCheck: { completed: false, completedAt: null },
            contractSend: { completed: false, completedAt: null },
            contractSigned: { completed: false, completedAt: null },
            payment: { completed: false, completedAt: null },
            invoice: { completed: false, completedAt: null }
        }
    };
    
    // 添加到项目列表
    projects.push(project);
    
    // 保存到本地存储
    saveProjects();
    
    // 刷新项目列表
    renderProjectList();
    
    // 更新收入统计
    calculateStats();
    
    // 关闭模态框
    closeAddProjectModal();
    
    // 显示成功提示
    alert('项目添加成功！');
}

// 渲染项目列表
function renderProjectList() {
    // 清空表格
    projectTableBody.innerHTML = '';
    
    // 使用筛选后的项目列表
    const displayProjects = filteredProjects.length > 0 ? filteredProjects : projects;
    
    // 没有项目时显示提示
    if (displayProjects.length === 0) {
        projectTableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: #999; padding: 20px;">暂无项目数据</td></tr>';
        return;
    }
    
    // 渲染每个项目
    displayProjects.forEach(project => {
        const row = document.createElement('tr');
        
        // 项目类型
        const typeText = project.type === 'litigation' ? '诉讼' : '专项';
        const typeClass = project.type === 'litigation' ? 'litigation' : 'special';
        
        // 到期时间显示
        const deadlineDisplay = project.deadline ? new Date(project.deadline).toLocaleDateString() : '-';
        
        // 项目状态
        const statusText = project.status === 'active' ? '正在服务' : '服务结束';
        const statusClass = project.status === 'active' ? 'active' : 'closed';
        
        // 检查行政事务是否全部完成
        let allTasksCompleted = false;
        if (project.adminTasks) {
            // 确保包含所有5个任务
            const requiredTasks = ['conflictCheck', 'contractSend', 'contractSigned', 'payment', 'invoice'];
            let allRequiredTasksExist = true;
            
            for (const taskName of requiredTasks) {
                if (!project.adminTasks[taskName]) {
                    allRequiredTasksExist = false;
                    break;
                }
            }
            
            if (allRequiredTasksExist) {
                // 检查所有任务是否都已完成
                const tasks = requiredTasks.map(taskName => project.adminTasks[taskName]);
                allTasksCompleted = tasks.every(task => task && task.completed === true);
            }
        }
        
        // 设置行政事务按钮颜色
        const adminTaskBtnClass = allTasksCompleted ? 'view-btn' : 'delete-btn';
        
        row.innerHTML = `
            <td><span class="type-tag ${typeClass}">${typeText}</span></td>
            <td>${project.clientName}</td>
            <td>${new Date(project.signDate).toLocaleDateString()}</td>
            <td>${deadlineDisplay}</td>
            <td>${project.servicePerson}</td>
            <td class="amount">¥${project.contractAmount.toFixed(2)}</td>
            <td class="amount">${project.projectIncome !== null ? `¥${project.projectIncome.toFixed(2)}` : '-'}</td>
            <td><span class="status-tag ${statusClass}">${statusText}</span></td>
            <td>
                <button class="action-btn view-btn" onclick="viewProject('${project.id}')">查看</button>
                <button class="action-btn edit-btn" onclick="editProject('${project.id}')">编辑</button>
                <button class="action-btn delete-btn" onclick="deleteProject('${project.id}')">删除</button>
                <button class="action-btn ${adminTaskBtnClass}" onclick="openAdminTasksModal('${project.id}')">行政事务</button>
            </td>
        `;
        
        projectTableBody.appendChild(row);
    });
}

// 查看项目详情
function viewProject(projectId) {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    // 构建详情HTML
    const typeText = project.type === 'litigation' ? '诉讼' : '专项';
    const subtypeLabel = project.type === 'litigation' ? '案由' : '自由填写';
    const deadlineDisplay = project.deadline ? new Date(project.deadline).toLocaleDateString() : '无';
    const statusText = project.status === 'active' ? '正在服务' : '服务结束';
    const statusClass = project.status === 'active' ? 'active' : 'closed';
    
    // 检查行政事务是否全部完成
    let allTasksCompleted = false;
    if (project.adminTasks) {
        // 确保包含所有5个任务
        const requiredTasks = ['conflictCheck', 'contractSend', 'contractSigned', 'payment', 'invoice'];
        let allRequiredTasksExist = true;
        
        for (const taskName of requiredTasks) {
            if (!project.adminTasks[taskName]) {
                allRequiredTasksExist = false;
                break;
            }
        }
        
        if (allRequiredTasksExist) {
            // 检查所有任务是否都已完成
            const tasks = requiredTasks.map(taskName => project.adminTasks[taskName]);
            allTasksCompleted = tasks.every(task => task && task.completed === true);
        }
    }
    
    // 设置行政事务按钮颜色
    const adminTaskBtnClass = allTasksCompleted ? 'view-btn' : 'delete-btn';
    
    // 初始化文件列表
    if (!project.files) {
        project.files = [];
    }
    
    // 生成文件列表HTML
    let filesHTML = '<ul class="file-list">';
    if (project.files.length > 0) {
        project.files.forEach((file, index) => {
            // 检查文件类型，判断是否支持在线预览
            const isPreviewable = isPreviewableFile(file.type);
            filesHTML += `
                <li class="file-item">
                    <div class="file-info">
                        <span class="file-name">${file.name}</span>
                        <span class="file-size">(${file.size} KB)</span>
                        <span class="file-date">${file.uploadedAt}</span>
                    </div>
                    <div class="file-actions">
                        ${isPreviewable ? `<button class="file-action-btn view-btn" onclick="previewFile('${project.id}', ${index})">预览</button>` : ''}
                        <button class="file-action-btn download-btn" onclick="downloadFile('${project.id}', ${index})">下载</button>
                        <button class="file-action-btn delete-btn" onclick="deleteFile('${project.id}', ${index})">删除</button>
                    </div>
                </li>
            `;
        });
    } else {
        filesHTML += '<li class="no-files">暂无上传文件</li>';
    }
    filesHTML += '</ul>';
    
    modalDetails.innerHTML = `
        <div class="detail-item">
            <strong>项目类型：</strong>
            <p>${typeText}</p>
        </div>
        <div class="detail-item">
            <strong>${subtypeLabel}：</strong>
            <p>${project.subtype}</p>
        </div>
        <div class="detail-item">
            <strong>客户名称：</strong>
            <p>${project.clientName}</p>
        </div>
        <div class="detail-item">
            <strong>签约时间：</strong>
            <p>${new Date(project.signDate).toLocaleDateString()}</p>
        </div>
        <div class="detail-item">
            <strong>到期时间：</strong>
            <p>${deadlineDisplay}</p>
        </div>
        <div class="detail-item">
            <strong>服务人员：</strong>
            <p>${project.servicePerson}</p>
        </div>
        <div class="detail-item">
            <strong>签约金额：</strong>
            <p class="amount">¥${project.contractAmount.toFixed(2)}</p>
        </div>
        <div class="detail-item">
            <strong>项目收入：</strong>
            <p class="amount">${project.projectIncome !== null ? `¥${project.projectIncome.toFixed(2)}` : '未填写'}</p>
        </div>
        <div class="detail-item">
            <strong>项目状态：</strong>
            <p><span class="status-tag ${statusClass}">${statusText}</span></p>
        </div>
        <div class="detail-item">
            <strong>服务跟进情况：</strong>
            <p>${project.followUp || '暂无'}</p>
        </div>
        <div class="detail-item">
            <strong>项目总结：</strong>
            <p>${project.summary || '暂无'}</p>
        </div>
        <div class="detail-item">
            <strong>创建时间：</strong>
            <p>${project.createdAt}</p>
        </div>
        <div class="detail-item">
            <strong>更新时间：</strong>
            <p>${project.updatedAt}</p>
        </div>
        
        <!-- 文件上传区域 -->
        <div class="detail-item" style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">
            <strong>项目文件：</strong>
            <div class="file-upload-section">
                <div class="file-upload-controls">
                    <input type="file" id="fileUpload" multiple>
                    <button class="action-btn view-btn" onclick="uploadFiles('${project.id}')">上传文件</button>
                </div>
                ${filesHTML}
            </div>
        </div>
        
        <div class="detail-item" style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">
            <strong>操作：</strong>
            <div style="margin-top: 10px; display: flex; gap: 10px; flex-wrap: wrap;">
                <button class="action-btn status-btn ${project.status === 'active' ? 'close' : 'reopen'}" onclick="toggleProjectStatus('${project.id}'); closeProjectModal();">
                    ${project.status === 'active' ? '结束服务' : '开始服务'}
                </button>
                <button class="action-btn ${adminTaskBtnClass}" onclick="closeProjectModal(); openAdminTasksModal('${project.id}');">
                    立案行政事务
                </button>
            </div>
        </div>
    `;
    
    // 显示模态框
    projectModal.style.display = 'block';
}

// 切换项目状态
function toggleProjectStatus(projectId) {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    const newStatus = project.status === 'active' ? 'closed' : 'active';
    const statusText = newStatus === 'active' ? '正在服务' : '服务结束';
    const oldStatusText = project.status === 'active' ? '正在服务' : '服务结束';
    
    if (confirm(`确定要将项目状态从${oldStatusText}更改为${statusText}吗？`)) {
        const now = new Date().toLocaleString();
        
        // 更新项目状态
        project.status = newStatus;
        project.updatedAt = now;
        
        // 添加编辑历史
        project.editHistory.push({
            date: now,
            action: '状态变更',
            details: `项目状态从${oldStatusText}变更为${statusText}`
        });
        
        // 保存到本地存储
        saveProjects();
        
        // 刷新项目列表
        renderProjectList();
        
        // 显示成功提示
        alert(`项目状态已变更为${statusText}！`);
    }
}

// 编辑项目
function editProject(projectId) {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    // 填充编辑表单
    editProjectId.value = project.id;
    
    // 设置项目类型
    document.querySelector(`input[name="editProjectType"][value="${project.type}"]`).checked = true;
    
    // 处理项目类型相关设置
    handleEditProjectTypeChange();
    
    // 设置表单值
    document.getElementById('editProjectSubtype').value = project.subtype;
    document.getElementById('editClientName').value = project.clientName;
    document.getElementById('editSignDate').value = project.signDate;
    document.getElementById('editDeadline').value = project.deadline || '';
    document.getElementById('editServicePerson').value = project.servicePerson;
    document.getElementById('editContractAmount').value = project.contractAmount;
    document.getElementById('editProjectIncome').value = project.projectIncome || '';
    document.getElementById('editFollowUp').value = project.followUp || '';
    document.getElementById('editSummary').value = project.summary || '';
    
    // 渲染编辑历史
    renderEditHistory(project.editHistory);
    
    // 显示编辑模态框
    editModal.style.display = 'block';
}

// 渲染编辑历史
function renderEditHistory(history) {
    if (!history || history.length === 0) {
        editHistory.innerHTML = '<div class="no-history">暂无编辑历史</div>';
        return;
    }
    
    // 按时间倒序排列
    const sortedHistory = [...history].sort((a, b) => {
        return new Date(b.date) - new Date(a.date);
    });
    
    editHistory.innerHTML = sortedHistory.map(item => `
        <div class="edit-history-item">
            <div class="edit-history-date">${item.date}</div>
            <div class="edit-history-content">
                <strong>${item.action}：</strong>${item.details}
            </div>
        </div>
    `).join('');
}

// 处理编辑项目类型切换
function handleEditProjectTypeChange() {
    const selectedType = document.querySelector('input[name="editProjectType"]:checked').value;
    
    if (selectedType === 'litigation') {
        // 诉讼类型：隐藏到期时间，标签显示"案由"
        editSubtypeLabel.textContent = '案由';
        editDeadlineGroup.classList.add('hidden');
        editDeadlineInput.removeAttribute('required');
    } else {
        // 专项类型：显示到期时间，标签显示"自由填写"
        editSubtypeLabel.textContent = '自由填写';
        editDeadlineGroup.classList.remove('hidden');
        editDeadlineInput.setAttribute('required', 'required');
    }
}

// 处理编辑表单提交
function handleEditFormSubmit(e) {
    e.preventDefault();
    
    const projectId = editProjectId.value;
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    // 获取表单数据
    const formData = new FormData(editForm);
    const now = new Date().toLocaleString();
    
    // 记录变更详情
    let changes = [];
    
    if (project.type !== formData.get('editProjectType')) {
        changes.push(`项目类型从${project.type === 'litigation' ? '诉讼' : '专项'}变更为${formData.get('editProjectType') === 'litigation' ? '诉讼' : '专项'}`);
    }
    
    if (project.subtype !== formData.get('editProjectSubtype')) {
        changes.push('案由/自由填写内容已变更');
    }
    
    if (project.clientName !== formData.get('editClientName')) {
        changes.push('客户名称已变更');
    }
    
    if (project.signDate !== formData.get('editSignDate')) {
        changes.push('签约时间已变更');
    }
    
    if (project.deadline !== formData.get('editDeadline')) {
        changes.push('到期时间已变更');
    }
    
    if (project.servicePerson !== formData.get('editServicePerson')) {
        changes.push('服务人员已变更');
    }
    
    if (project.contractAmount !== parseFloat(formData.get('editContractAmount'))) {
        changes.push('签约金额已变更');
    }
    
    const newIncome = formData.get('editProjectIncome') ? parseFloat(formData.get('editProjectIncome')) : null;
    if (project.projectIncome !== newIncome) {
        changes.push('项目收入已变更');
    }
    
    if (project.followUp !== formData.get('editFollowUp')) {
        changes.push('服务跟进情况已更新');
    }
    
    if (project.summary !== formData.get('editSummary')) {
        changes.push('项目总结已更新');
    }
    
    // 更新项目数据
    project.type = formData.get('editProjectType');
    project.subtype = formData.get('editProjectSubtype');
    project.clientName = formData.get('editClientName');
    project.signDate = formData.get('editSignDate');
    project.deadline = formData.get('editDeadline') || '';
    project.servicePerson = formData.get('editServicePerson');
    project.contractAmount = parseFloat(formData.get('editContractAmount'));
    project.projectIncome = formData.get('editProjectIncome') ? parseFloat(formData.get('editProjectIncome')) : null;
    project.followUp = formData.get('editFollowUp') || '';
    project.summary = formData.get('editSummary') || '';
    project.updatedAt = now;
    
    // 添加编辑历史
    if (changes.length > 0) {
        project.editHistory.push({
            date: now,
            action: '项目编辑',
            details: changes.join('；')
        });
    }
    
    // 保存到本地存储
    saveProjects();
    
    // 刷新项目列表
    renderProjectList();
    
    // 更新收入统计
    calculateStats();
    
    // 关闭编辑模态框
    closeEditModalFunc();
    
    // 显示成功提示
    alert('项目编辑成功！');
}

// 关闭编辑模态框
function closeEditModalFunc() {
    editModal.style.display = 'none';
}

// 打开立案行政事务弹窗
function openAdminTasksModal(projectId) {
    // 设置项目ID
    adminTasksProjectId.value = projectId;
    
    // 获取项目信息
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    // 初始化任务状态
    initAdminTasks(project);
    
    // 显示模态框
    adminTasksModal.style.display = 'block';
}

// 关闭立案行政事务弹窗
function closeAdminTasksModalFunc() {
    adminTasksModal.style.display = 'none';
}

// 初始化行政事务任务
function initAdminTasks(project) {
    // 如果项目没有adminTasks属性，初始化
    if (!project.adminTasks) {
        project.adminTasks = {
            conflictCheck: { completed: false, completedAt: null },
            contractSend: { completed: false, completedAt: null },
            contractSigned: { completed: false, completedAt: null },
            payment: { completed: false, completedAt: null },
            invoice: { completed: false, completedAt: null }
        };
    }
    
    // 更新界面显示
    adminTaskCheckboxes.forEach(checkbox => {
        const taskName = checkbox.dataset.task;
        const task = project.adminTasks[taskName];
        
        // 设置勾选状态
        checkbox.checked = task.completed;
        
        // 更新完成时间显示
        const timeElement = document.querySelector(`.task-time[data-task="${taskName}"] .time-value`);
        if (task.completed && task.completedAt) {
            timeElement.textContent = task.completedAt;
            timeElement.style.color = '#28a745';
        } else {
            timeElement.textContent = '未完成';
            timeElement.style.color = '#6c757d';
        }
    });
}

// 处理任务勾选变化
function handleTaskCheckboxChange(e) {
    const checkbox = e.target;
    const taskName = checkbox.dataset.task;
    const isChecked = checkbox.checked;
    
    // 更新完成时间
    const timeElement = document.querySelector(`.task-time[data-task="${taskName}"] .time-value`);
    if (isChecked) {
        const now = new Date().toLocaleString();
        timeElement.textContent = now;
        timeElement.style.color = '#28a745';
    } else {
        timeElement.textContent = '未完成';
        timeElement.style.color = '#6c757d';
    }
}

// 保存行政事务任务
function saveAdminTasks() {
    const projectId = adminTasksProjectId.value;
    const project = projects.find(p => p.id === projectId);
    
    if (!project) {
        alert('项目不存在！');
        return;
    }
    
    // 确保adminTasks包含所有5个任务
    if (!project.adminTasks) {
        project.adminTasks = {
            conflictCheck: { completed: false, completedAt: null },
            contractSend: { completed: false, completedAt: null },
            contractSigned: { completed: false, completedAt: null },
            payment: { completed: false, completedAt: null },
            invoice: { completed: false, completedAt: null }
        };
    }
    
    // 更新所有5个任务的状态（确保每个任务都被处理）
    const allTaskNames = ['conflictCheck', 'contractSend', 'contractSigned', 'payment', 'invoice'];
    
    for (const taskName of allTaskNames) {
        const checkbox = document.querySelector(`.admin-task-checkbox[data-task="${taskName}"]`);
        const isChecked = checkbox ? checkbox.checked : false;
        const timeElement = document.querySelector(`.task-time[data-task="${taskName}"] .time-value`);
        const completedAt = isChecked ? timeElement.textContent : null;
        
        project.adminTasks[taskName] = {
            completed: isChecked,
            completedAt: completedAt
        };
    }
    
    // 更新项目的更新时间
    project.updatedAt = new Date().toLocaleString();
    
    // 添加编辑历史
    project.editHistory.push({
        date: project.updatedAt,
        action: '行政事务更新',
        details: '更新了立案行政事务状态'
    });
    
    // 保存到本地存储
    saveProjects();
    
    // 关闭模态框
    closeAdminTasksModalFunc();
    
    // 刷新项目列表，确保按钮颜色更新
    renderProjectList();
    
    // 显示成功提示
    alert('行政事务状态保存成功！');
}

// 关闭项目详情模态框
function closeProjectModal() {
    projectModal.style.display = 'none';
}

// 删除项目
function deleteProject(projectId) {
    if (confirm('确定要删除这个项目吗？')) {
        // 从项目列表中删除
        projects = projects.filter(p => p.id !== projectId);
        
        // 保存到本地存储
    saveProjects();
    
    // 刷新项目列表
    renderProjectList();
    
    // 更新收入统计
    calculateStats();
    
    // 显示成功提示
    alert('项目删除成功！');
    }
}

// 处理搜索
function handleSearch() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    
    if (!searchTerm) {
        filteredProjects = [];
        renderProjectList();
        return;
    }
    
    // 搜索项目
    filteredProjects = projects.filter(project => {
        return (
            project.clientName.toLowerCase().includes(searchTerm) ||
            project.subtype.toLowerCase().includes(searchTerm) ||
            project.servicePerson.toLowerCase().includes(searchTerm) ||
            project.followUp.toLowerCase().includes(searchTerm) ||
            project.summary.toLowerCase().includes(searchTerm)
        );
    });
    
    // 应用类型筛选
    const selectedType = typeFilter.value;
    if (selectedType !== 'all') {
        filteredProjects = filteredProjects.filter(project => project.type === selectedType);
    }
    
    // 渲染结果
    renderProjectList();
}

// 清除搜索
function clearSearch() {
    searchInput.value = '';
    filteredProjects = [];
    typeFilter.value = 'all';
    renderProjectList();
}

// 处理类型筛选
function handleTypeFilter() {
    const selectedType = typeFilter.value;
    
    if (selectedType === 'all') {
        filteredProjects = [];
    } else {
        // 先检查是否有搜索条件
        const searchTerm = searchInput.value.trim().toLowerCase();
        
        if (searchTerm) {
            // 有搜索条件，基于搜索结果筛选
            handleSearch();
        } else {
            // 无搜索条件，直接筛选所有项目
            filteredProjects = projects.filter(project => project.type === selectedType);
        }
    }
    
    renderProjectList();
}

// 保存项目到本地存储
function saveProjects() {
    localStorage.setItem('projects', JSON.stringify(projects));
}

// 从本地存储加载项目
function loadProjects() {
    const savedProjects = localStorage.getItem('projects');
    if (savedProjects) {
        projects = JSON.parse(savedProjects);
        
        // 确保所有项目都有必要的字段
        projects.forEach(project => {
            // 如果没有状态字段，默认设置为活跃
            if (!project.status) {
                project.status = 'active';
            }
            
            // 如果没有编辑历史，初始化一个空数组
            if (!project.editHistory) {
                project.editHistory = [];
            }
            
            // 如果没有创建时间和更新时间，设置默认值
            if (!project.createdAt) {
                project.createdAt = new Date().toLocaleString();
            }
            if (!project.updatedAt) {
                project.updatedAt = project.createdAt;
            }
            
            // 如果没有行政事务字段，初始化
            if (!project.adminTasks) {
                project.adminTasks = {
                    conflictCheck: { completed: false, completedAt: null },
                    contractSend: { completed: false, completedAt: null },
                    contractSigned: { completed: false, completedAt: null },
                    payment: { completed: false, completedAt: null },
                    invoice: { completed: false, completedAt: null }
                };
            }
            
            // 如果没有文件数组，初始化
            if (!project.files) {
                project.files = [];
            }
            
            // 如果没有项目收入字段，初始化
            if (project.projectIncome === undefined) {
                project.projectIncome = null;
            }
        });
        
        // 保存修复后的项目数据
        saveProjects();
    }
}

// 上传文件
function uploadFiles(projectId) {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    
    const fileInput = document.getElementById('fileUpload');
    const files = fileInput.files;
    
    if (files.length === 0) {
        alert('请选择要上传的文件！');
        return;
    }
    
    // 处理每个文件
    Array.from(files).forEach(file => {
        // 创建FileReader读取文件内容
        const reader = new FileReader();
        
        reader.onload = (e) => {
            // 创建文件对象
            const fileObj = {
                name: file.name,
                size: Math.round(file.size / 1024), // 转换为KB
                type: file.type,
                uploadedAt: new Date().toLocaleString(),
                content: e.target.result // 文件内容，base64格式
            };
            
            // 添加到项目文件列表
            project.files.push(fileObj);
            
            // 更新项目更新时间
            project.updatedAt = new Date().toLocaleString();
            
            // 添加编辑历史
            project.editHistory.push({
                date: project.updatedAt,
                action: '文件上传',
                details: `上传了文件：${file.name}`
            });
            
            // 保存到本地存储
            saveProjects();
            
            // 重新加载项目详情，更新文件列表
            viewProject(projectId);
        };
        
        reader.onerror = () => {
            alert(`文件 ${file.name} 上传失败！`);
        };
        
        // 读取文件为DataURL（base64格式）
        reader.readAsDataURL(file);
    });
    
    // 清空文件选择
    fileInput.value = '';
    
    // 显示成功提示
    alert(`共上传 ${files.length} 个文件！`);
}

// 下载文件
function downloadFile(projectId, index) {
    const project = projects.find(p => p.id === projectId);
    if (!project || !project.files || !project.files[index]) return;
    
    const file = project.files[index];
    
    // 创建下载链接
    const link = document.createElement('a');
    link.href = file.content;
    link.download = file.name;
    
    // 触发下载
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 检查文件是否支持在线预览
function isPreviewableFile(fileType) {
    const previewableTypes = {
        // 图片类型
        'image/jpeg': true,
        'image/png': true,
        'image/gif': true,
        'image/svg+xml': true,
        'image/webp': true,
        // 文本类型
        'text/plain': true,
        'text/csv': true,
        'text/html': true,
        'text/css': true,
        'text/javascript': true,
        // PDF
        'application/pdf': true,
        // 办公文档（部分浏览器支持）
        'application/msword': true,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': true,
        'application/vnd.ms-excel': true,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': true,
        'application/vnd.ms-powerpoint': true,
        'application/vnd.openxmlformats-officedocument.presentationml.presentation': true
    };
    
    return previewableTypes[fileType] || false;
}

// 预览文件
function previewFile(projectId, index) {
    const project = projects.find(p => p.id === projectId);
    if (!project || !project.files || !project.files[index]) return;
    
    const file = project.files[index];
    
    // 创建预览模态框
    const previewModal = document.createElement('div');
    previewModal.className = 'modal';
    previewModal.style.display = 'block';
    
    // 创建预览内容
    let previewContent = '';
    
    if (file.type.startsWith('image/')) {
        // 图片预览
        previewContent = `<img src="${file.content}" alt="${file.name}" style="max-width: 100%; max-height: 70vh; object-fit: contain;">`;
    } else if (file.type === 'application/pdf') {
        // PDF预览（使用浏览器内置PDF查看器）
        previewContent = `<iframe src="${file.content}" style="width: 100%; height: 70vh; border: none;"></iframe>`;
    } else if (file.type.startsWith('text/')) {
        // 文本文件预览
        // 使用fetch获取base64内容并转换为文本
        fetch(file.content)
            .then(response => response.text())
            .then(text => {
                const textArea = previewModal.querySelector('.preview-text');
                if (textArea) {
                    textArea.value = text;
                }
            });
        previewContent = `<textarea class="preview-text" style="width: 100%; height: 70vh; padding: 15px; font-family: monospace; font-size: 14px; resize: none; border: 1px solid #ddd; border-radius: 4px;"></textarea>`;
    } else {
        // 不支持的预览类型
        previewContent = `<div style="text-align: center; padding: 50px; color: #666;"><p>该文件类型不支持在线预览</p><p>请下载后查看</p></div>`;
    }
    
    previewModal.innerHTML = `
        <div class="modal-content">
            <span class="close" onclick="this.parentElement.parentElement.remove()">&times;</span>
            <h3>文件预览 - ${file.name}</h3>
            <div class="preview-container">
                ${previewContent}
            </div>
            <div style="text-align: center; margin-top: 20px;">
                <button class="action-btn download-btn" onclick="downloadFile('${projectId}', ${index}); this.parentElement.parentElement.parentElement.remove()">下载文件</button>
                <button class="action-btn edit-btn" onclick="this.parentElement.parentElement.parentElement.remove()">关闭预览</button>
            </div>
        </div>
    `;
    
    // 添加到页面
    document.body.appendChild(previewModal);
    
    // 点击模态框外部关闭
    previewModal.onclick = function(e) {
        if (e.target === this) {
            this.remove();
        }
    };
    
    // ESC键关闭
    const closePreview = function(e) {
        if (e.key === 'Escape') {
            previewModal.remove();
            document.removeEventListener('keydown', closePreview);
        }
    };
    document.addEventListener('keydown', closePreview);
}

// 删除文件
function deleteFile(projectId, index) {
    const project = projects.find(p => p.id === projectId);
    if (!project || !project.files || !project.files[index]) return;
    
    const file = project.files[index];
    
    if (confirm(`确定要删除文件 ${file.name} 吗？`)) {
        // 从数组中删除
        project.files.splice(index, 1);
        
        // 更新项目更新时间
        project.updatedAt = new Date().toLocaleString();
        
        // 添加编辑历史
        project.editHistory.push({
            date: project.updatedAt,
            action: '文件删除',
            details: `删除了文件：${file.name}`
        });
        
        // 保存到本地存储
        saveProjects();
        
        // 重新加载项目详情，更新文件列表
        viewProject(projectId);
        
        // 显示成功提示
        alert(`文件 ${file.name} 已删除！`);
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', init);

