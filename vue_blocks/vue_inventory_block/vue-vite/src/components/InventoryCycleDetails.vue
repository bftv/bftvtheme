<template>
  <div class="container-fluid">
    <app-status
      :loading="loading"
      :screenmsg="screenmsg"
      :screenmsgtype="screenmsgtype"
      :screenmsgicon="screenmsgicon"
      :authenticated="authenticated"
      :showAdminContact="showAdminContact"
      @authenticate="authenticate"
    />
    <div v-if="accessLevels.level2 || accessLevels.level2v">
      <div class="row mt-3">
        <div class="col-md-12 text-end">
          <a href="#" @click.prevent="$router.push({ name: 'inventoryMain' })"><i class="fa-solid fa-arrow-left me-1"></i>Back to Inventory Cycles</a>
        </div>
      </div>
      <div v-if="cycle" class="row g-3 my-3">
        <div class="col-md">
          <div class="card">
            <div class="card-body text-center">
              <h4>{{ cycle.name }}</h4>
              <div><strong>Year: </strong>{{ cycle.inventory_year }}, <strong>Deadline: </strong>{{ convertDateFormat(cycle.deadline, 'date') }}</div>
            </div>
          </div>
        </div>
        <div class="col-md">
          <div class="card">
            <div class="card-body text-center">
              <h4>{{ cycle.root_department }}</h4>
              <div><strong>Status: </strong><span class="text-capitalize">{{ cycle.status.replaceAll('_', ' ') }}</span></div>
            </div>
          </div>
        </div>
        <div v-if="inventorySummary.total > 0" class="row g-3 my-3">
          <div class="col-md"><div class="card"><div class="card-body text-center"><h4>{{ inventorySummary.total }}</h4><div>Total Equipment</div></div></div></div>
          <div class="col-md"><div class="card"><div class="card-body text-center"><h4>{{ inventorySummary.new }}</h4><div>New</div></div></div></div>
          <div class="col-md"><div class="card"><div class="card-body text-center"><h4>{{ inventorySummary.changed }}</h4><div>Changed</div></div></div></div>
          <div class="col-md"><div class="card"><div class="card-body text-center"><h4>{{ inventorySummary.unchanged }}</h4><div>Unchanged</div></div></div></div>
          <div class="col-md"><div class="card"><div class="card-body text-center"><h4 class="color-poppy">{{ inventorySummary.unassigned }}</h4><div>Unassigned</div></div></div></div>
        </div>
        <hr class="mt-4">
        <div class="row mt-3">
          <div class="col-md-6">
            <h4 class="mb-3">Equipment Inventory</h4>
          </div>
          <div class="col-md-6 text-end">
            <button v-if="accessLevels.level2 && authenticated && canReimport" type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modal-import-inv"><i class="fa-solid fa-file-import me-1"></i>Import Campus Inventory List</button>
          </div>
        </div>
        <div v-if="listData.length === 0 && !loading" class="alert alert--info mt-3">
          No equipment has been imported for this inventory cycle.
        </div>
        <div v-else-if="listData.length > 0">
          <div class="row">
            <div class="col-md-3">
              <select id="dep_search" class="filter-box" v-model="searchTextDep">
                <option value="">Filter by all Departments</option>
                <option v-for="department in departments" :key="department.id" :value="String(department.id)">{{ department.department }}</option>
              </select>
            </div>
            <div class="col-md-3">
              <select id="lab_search" class="filter-box" v-model="searchTextLab">
                <option value="">Filter by all Labs</option>
                <option v-for="lab in availableLabs" :key="lab.key" :value="lab.key">{{ lab.name }}</option>
              </select>
            </div>
            <div class="col-md-3">
              <select id="imp_status_search" class="filter-box" v-model="searchTextImportStatus">
                <option value="">Filter by all Import Statuses</option>
                <option value="new">New</option>
                <option value="changed">Changed</option>
                <option value="unchanged">Unchanged</option>
              </select>
            </div>
            <div class="col-md-3">
              <button v-if="hasActiveFilters" type="button" class="btn btn-primary btn-sm" @click="resetFilters"><i class="fa-solid fa-filter-circle-xmark me-1"></i>Clear Filters</button>
            </div>
          </div>
          <div v-if="hasActiveFilters" class="small text-muted mt-3">Showing {{ filteredEquipmentCount }} of {{ inventorySummary.total }} equipment records.</div>
          <div v-if="hasActiveFilters && filteredEquipmentCount === 0" class="alert alert--info mt-3">No equipment matches the selected filters.</div>
          <div v-if="filteredDepartments.length > 0" class="mt-3">
            <div v-for="department in filteredDepartments" :key="department.id" class="card mb-3">
              <div class="card-header card-custom-header">
                <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
                  <h5 class="mb-0">{{ department.department }} <span class="badge bg-999 ms-2">{{ department.equipment_count }} Equipment</span></h5>
                  <button v-if="accessLevels.level2 && authenticated" type="button" class="btn btn-primary btn-sm" @click="openCustodialCertification(department)"><i class="fa-solid fa-file-signature me-1"></i>Custodial Certification</button>
                </div>
              </div>
              <div class="card-body">
                <div v-for="lab in department.labs" :key="lab.cycle_labid" class="card mb-2">
                  <div class="card-header d-flex justify-content-between align-items-center">
                    <div class="d-flex align-items-center flex-wrap gap-2">
                      <div role="button" @click="toggleLab(lab.cycle_labid)" :class="lab.is_unassigned ? 'color-poppy' : 'color-putah'">
                        <i :class="isLabExpanded(lab.cycle_labid) ? 'fa-solid fa-chevron-down' : 'fa-solid fa-chevron-right'" class="fs-6 me-2"></i>
                        <strong>{{ lab.lab_name }}</strong>
                        <span class="badge ms-2" :class="lab.is_unassigned ? 'bg-poppy' : 'bg-putah'">{{ lab.equipment_count }}</span>
                      </div>
                      <div v-if="accessLevels.level2 && authenticated && cycle?.status === 'in_progress' && getSelectedEquipmentForLab(lab).length > 0" class="d-flex align-items-center flex-wrap gap-2 ms-3">
                        <span class="text-muted small">{{ getSelectedEquipmentForLab(lab).length }} selected</span>
                        <a href="#" data-bs-toggle="modal" data-bs-target="#modal-assign-equipment" @click.prevent="selectBulkRecords(department, lab)" :title="lab.is_unassigned ? 'Assign selected equipment' : 'Reassign selected equipment'"><i class="fa-solid fa-arrows-rotate ms-1 me-1"></i></a>
                        <a href="#" class="small" @click.prevent="clearLabSelection(lab)" title="Clear selection"><i class="fa-solid fa-circle-xmark"></i></a>
                      </div>
                    </div>
                    <div class="d-flex align-items-center gap-2 flex-wrap justify-content-end">
                      <small v-if="lab.last_notification_at && ['pending','notified','in_progress'].includes(lab.review_status)" class="text-muted" :title="'Last sent: ' + lab.last_notification_at">
                        Last sent: {{ formatNotificationDate(lab.last_notification_at) }}
                      </small>
                      <a href="#" v-if="authenticated && cycle?.status === 'in_progress' && !lab.is_unassigned && (accessLevels.level2 || (accessLevels.level2v && lab.last_notification_at)) && ['pending','notified','in_progress'].includes(lab.review_status)" :disabled="lab.last_notification_at && !Number(lab.notification_cooldown_passed)" :title="lab.last_notification_at && !Number(lab.notification_cooldown_passed) ? 'Resend available 24 hours after the last email' : 'Send lab notification'" @click.prevent="openNotificationModal(department, lab)">
                        <i class="fa-solid fa-envelope me-2"></i>
                      </a>
                      <small v-if="lab.review_submitted_at" class="text-muted">Submitted: {{ formatNotificationDate(lab.review_submitted_at) }}</small>
                      <a href="#" v-if="accessLevels.level2 && authenticated && ['submitted','approved','revision_requested'].includes(lab.review_status)" class="btn btn-sm btn-primary" style="margin-bottom: 0 !important" @click.prevent="openAdminReview(lab)"><i class="fa-solid fa-clipboard-check me-1"></i>Review Submission</a>
                      <span v-if="isLabReconciled(lab)" class="badge bg-success d-inline-flex align-items-center gap-1" title="All equipment corrections reconciled"><i class="fa-solid fa-check-double fw-bold"></i> RECONCILED</span>
                      <span v-if="!isLabReconciled(lab)" class="badge text-capitalize" :class="{'bg-secondary':lab.review_status==='pending','bg-info text-dark':['notified','in_progress'].includes(lab.review_status),'bg-success':['submitted','approved'].includes(lab.review_status),'bg-warning text-dark':lab.review_status==='revision_requested'}">{{ (lab.review_status || 'pending').replaceAll('_',' ') }}</span>
                    </div>
                  </div>
                  <div v-if="isLabExpanded(lab.cycle_labid)" class="card-body p-0">
                    <div class="table-responsive">
                      <table class="table table-striped table-hover mb-0">
                        <thead class="thead-light">
                          <tr class="row-second-header">
                            <th v-if="accessLevels.level2 && authenticated && cycle?.status === 'in_progress'" style="width:40px">
                              <input type="checkbox" :checked="isLabFullySelected(lab)" v-indeterminate="isLabPartiallySelected(lab)" :disabled="lab.lab_status !== 'pending' || lab.review_status !== 'pending' || getSelectableEquipmentForLab(lab).length === 0" :aria-label="'Select all equipment in ' + lab.lab_name" @change="toggleLabSelection(lab, $event.target.checked)">
                            </th>
                            <th>UCOP Tag</th>
                            <th>Description</th>
                            <th>Serial Number</th>
                            <th>Building</th>
                            <th>Import Status</th>
                            <th>Certification</th>
                          </tr>
                        </thead>
                        <tbody>
                          <template v-for="item in lab.equipment" :key="item.cycle_equipmentid">
                            <tr>
                              <td v-if="accessLevels.level2 && authenticated && cycle?.status === 'in_progress'">
                                <input v-if="item.certification_status === 'pending' && lab.lab_status === 'pending' && lab.review_status === 'pending'" type="checkbox" :value="Number(item.cycle_equipmentid)" v-model="selectedEquipmentIds">
                              </td>
                              <td>{{ item.ucop_tag }}</td>
                              <td>
                                <a href="#" v-if="accessLevels.level2 && authenticated && item.certification_status === 'pending' && lab.lab_status === 'pending' && lab.review_status === 'pending'" data-bs-toggle="modal" data-bs-target="#modal-assign-equipment" @click.prevent="selectEquipment(item)" :title="lab.is_unassigned ? 'Assign' : 'Reassign'"><i class="fa-solid fa-arrows-rotate me-1"></i></a>
                                <a href="#" v-if="item.has_differences" class="color-poppy me-1" @click.prevent="showEquipmentDifferences(item)" :title="'View ' + getDifferenceCount(item) + ' difference(s)'" :aria-label="'View differences for equipment ' + item.ucop_tag"><i class="fa-solid fa-circle-exclamation"></i></a>
                                {{ item.asset_description || '—' }}
                                <div v-if="item.proposed_depid && Number(item.proposed_depid) !== Number(department.id)" class="small color-poppy mt-1">
                                  <i class="fa-solid fa-arrow-right-arrow-left me-1"></i>
                                  Pending Transfer to {{ item.proposed_department_abbr || item.proposed_department_name }} — {{ item.proposed_lab_name }}
                                </div>
                              </td>
                              <td>{{ item.serial_number || '—' }}</td>
                              <td>{{ item.building || '—' }}</td>
                              <td>
                                <span v-if="item.import_action === 'new'" class="badge bg-success">New</span>
                                <span v-else-if="item.has_differences" class="badge bg-warning text-dark">Changed ({{ getDifferenceCount(item) }})</span>
                                <span v-else class="badge bg-secondary">Unchanged</span>
                              </td>
                              <td><span class="badge bg-info text-dark">{{ item.certification_status }}</span></td>
                            </tr>
                          </template>
                          <tr v-if="lab.equipment.length === 0"><td :colspan="accessLevels.level2 && authenticated && cycle?.status === 'in_progress' ? 7 : 6" class="text-center text-muted">No equipment assigned.</td></tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div v-else>
      <div class="alert alert--error">
        <i class="far fa-times-circle fa-2x alert--error-icon"></i> You are not authorized to view this page.
      </div>
    </div>
  </div>
  <!-- Modal Import -->
  <div  v-if="accessLevels.level2" class="modal fade" id="modal-import-inv" tabindex="-1" aria-labelledby="modal-import-inv-label" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-import-inv-label">Import Inventory List</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" :disabled="importingInv"></button>
        </div>
        <form method="post" @submit.prevent="importInv">
          <div class="modal-body">
            <div class="row">
              <div class="col-md-12">
                <label for="importInvFile" class="input-label required">Choose a file:</label>
                <input type="file" id="importInvFile" name="importInvFile" accept=".csv,text/csv" :disabled="importingInv" required>
              </div>
              <div class="col-md-12 mt-3">
                <small v-if="inventorySummary.total > 0" class="color-poppy"><i class="fa-solid fa-triangle-exclamation me-1"></i>Re-importing will replace the current inventory cycle equipment and lab assignments. Existing master equipment records will not be overwritten.</small>
                <small v-else>Missing users, buildings, and rooms will be created automatically. Existing equipment records will not be overwritten.</small>
              </div>
              <div v-if="importingInv" class="mt-3" role="status">
                <div class="d-flex justify-content-between"><span>{{ importStage }}</span><span>{{ importProgress }}%</span></div>
                <div class="progress" role="progressbar" :aria-valuenow="importProgress" aria-valuemin="0" aria-valuemax="100">
                  <div class="progress-bar progress-bar-striped progress-bar-animated" :style="{ width: importProgress + '%' }"></div>
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" :disabled="importingInv">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm" :disabled="importingInv">{{ importingInv ? 'Importing...' : 'Import' }}</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Modal Equipment Differences -->
  <div class="modal fade" id="modal-equipment-differences" tabindex="-1" aria-labelledby="modal-equipment-differences-label" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-scrollable">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-equipment-differences-label"><i class="fa-solid fa-code-compare me-2"></i>Equipment Differences</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div v-if="selectedEquipment" class="modal-body">
          <div class="mb-3">
            <div><strong>UCOP Tag:</strong> {{ selectedEquipment.ucop_tag }}</div>
            <div><strong>Description:</strong> {{ selectedEquipment.asset_description || '—' }}</div>
            <div><strong>Serial Number:</strong> {{ selectedEquipment.serial_number || '—' }}</div>
          </div>
          <div class="alert alert--warning py-2">
            <i class="fa-solid fa-circle-info me-1"></i>
            The following information differs between the system inventory and the imported campus inventory. Existing master equipment records have not been modified.
          </div>
          <div class="table-responsive">
            <table class="table table-sm table-bordered table-striped mb-0">
              <thead>
                <tr>
                  <th style="width:25%">Field</th>
                  <th style="width:37.5%">System Value</th>
                  <th style="width:37.5%">Campus Value</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(difference, field) in selectedEquipment.display_differences || selectedEquipment.field_differences || {}" :key="field">
                  <td class="fw-semibold">{{ formatDifferenceField(field) }}</td>
                  <td>{{ formatInventoryValue(difference.old) }}</td>
                  <td class="text-primary fw-semibold">{{ formatInventoryValue(difference.new) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal">Close</button>
        </div>
      </div>
    </div>
  </div>
  <!-- Administrator Submission Review Modal -->
  <div class="modal fade" id="modal-lab-admin-review" tabindex="-1" aria-labelledby="modal-lab-admin-review-label" aria-hidden="true">
    <div class="modal-dialog modal-xl modal-dialog-scrollable">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-lab-admin-review-label"><i class="fa-solid fa-clipboard-check me-2"></i>Lab Verification — {{ adminReviewStage === 'reconciliation' ? 'Reconciliation' : 'Administrator Review' }}</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" :disabled="adminReviewSaving" aria-label="Close"></button>
        </div>
        <div class="modal-body">
          <div v-if="adminReviewLoading" class="text-center py-4"><i class="fa-solid fa-spinner fa-spin me-2"></i>Loading submitted verification...</div>
          <template v-else-if="adminReviewLab && adminReviewStage === 'review'">
            <div class="d-flex flex-wrap justify-content-between gap-2 mb-3">
              <div>
                <strong>{{ adminReviewLab.lab_name }}</strong> — {{ adminReviewLab.department_name }}
                <div class="small text-muted">Submitted by {{ adminReviewLab.submitted_by_name || 'Unknown' }} on {{ convertDateFormat(adminReviewLab.review_submitted_at, 'datetime', true) || '—' }}</div>
              </div>
              <span class="badge bg-info text-dark text-capitalize align-self-start">{{ adminReviewLab.review_status.replaceAll('_', ' ') }}</span>
            </div>
            <div class="alert alert--info py-2">System and Campus values are the snapshots captured for this inventory cycle. Certified values are the lab's submitted values, including any proposed corrections. Approving a review records the decision only; it does not update master equipment.</div>
            <div class="row g-2 mb-3">
              <div class="col-md-6">
                <input type="text" v-model="adminReviewSearch" placeholder="Search UCOP tag, description or serial number">
              </div>
              <div class="col-md-4">
                <select v-model="adminReviewFilter">
                  <option value="all">All equipment</option>
                  <option value="attention">Needs attention</option>
                  <option value="pending">Pending admin decision</option>
                </select>
              </div>
              <div class="col-md-2 text-end small align-self-center">{{ adminReviewItems.length }} equipment</div>
            </div>
            <div v-if="adminReviewLab.review_status === 'submitted'" class="d-flex flex-wrap align-items-end gap-2 mb-3">
              <div class="flex-grow-1" style="min-width:220px"><label class="form-label small mb-1">Bulk rejection reason (required for Reject All)</label><input type="text" class="form-control form-control-sm" v-model="adminBulkNotes" maxlength="5000" placeholder="Reason for rejecting all equipment"></div>
              <button type="button" class="btn btn-primary btn-sm" :disabled="adminReviewSaving || !adminReviewItems.length" @click="bulkAdminReviewDecision('approved')">Approve All</button>
              <button type="button" class="btn btn-primary btn-sm" :disabled="adminReviewSaving || !adminReviewItems.length" @click="bulkAdminReviewDecision('rejected')">Reject All</button>
            </div>
            <div v-for="item in filteredAdminReviewItems" :key="item.cycle_equipmentid" class="card mb-3">
              <div class="card-header d-flex flex-wrap justify-content-between gap-2 align-items-center">
                <button type="button" class="btn btn-link text-start text-decoration-none flex-grow-1 p-0" style="justify-content: normal;" :aria-expanded="adminExpandedEquipment === item.cycle_equipmentid" @click="toggleAdminEquipment(item.cycle_equipmentid)">
                  <i class="fa-solid me-2" :class="adminExpandedEquipment === item.cycle_equipmentid ? 'fa-chevron-down' : 'fa-chevron-right'"></i>
                  <strong>{{ item.ucop_tag }}</strong>
                  <span class="ms-2">{{ item.asset_description || '—' }}</span>
                  <div class="small text-muted ms-2">({{ adminReviewLabel(item.verification_status) }})</div>
                </button>
                <span class="badge" :class="item.admin_status === 'approved' ? 'bg-success' : item.admin_status === 'rejected' ? 'bg-danger' : 'bg-secondary'">{{ adminReviewLabel(item.admin_status || 'pending') }}</span>
              </div>
              <div v-if="adminExpandedEquipment === item.cycle_equipmentid" class="card-body">
                <div class="table-responsive">
                  <table class="table table-sm table-bordered table-striped mb-2">
                    <thead>
                      <tr>
                        <th style="width:22%">Field</th>
                        <th style="width:26%">System Value</th>
                        <th style="width:26%">Campus Value</th>
                        <th style="width:26%">Certified Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="field in adminReviewFields(item)" :key="field" :class="{ 'tr-red': adminCertifiedDiffers(item, field) }">
                        <td class="fw-semibold">{{ adminReviewLabel(field) }}</td>
                        <td>{{ adminReviewDisplayValue(item, field, 'system') }}</td>
                        <td>{{ adminReviewDisplayValue(item, field, 'campus') }}</td>
                        <td :class="adminCertifiedDiffers(item,field) ? 'text-primary fw-semibold' : ''">{{ adminReviewDisplayValue(item, field, 'certified') }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div v-if="item.review_notes" class="small mb-2"><strong>Lab verification notes:</strong> {{ item.review_notes }}</div>
                <div v-if="item.evidence_count" class="small mb-2">
                  <i class="fa-solid fa-paperclip me-1"></i>Retirement evidence:
                  <a v-for="file in (item.retirement_evidence_files || [])" :key="file.id"
                    :href="baseurl + '/inventory-retirement-file-download.php?id=' + encodeURIComponent(file.id)"
                    class="ms-2" target="_blank" rel="noopener noreferrer">
                    <i class="fa-solid fa-download me-1"></i>{{ file.original_name }}
                  </a>
                </div>
                <div v-if="adminReviewLab.review_status === 'submitted'" class="row g-2 align-items-end">
                  <div class="col-md-3">
                    <label class="input-label required">Admin decision</label>
                    <select v-model="adminReviewDecisions[item.reviewid].status" @change="adminDecisionErrors[item.reviewid] = ''" :disabled="adminReviewSaving" required>
                      <option value="pending">Pending</option>
                      <option value="approved">Approve</option>
                      <option value="rejected">Reject</option>
                    </select>
                  </div>
                  <div class="col-md-7">
                    <label class="input-label">Admin notes</label>
                    <input type="text" v-model="adminReviewDecisions[item.reviewid].notes" @input="adminDecisionErrors[item.reviewid] = ''" :disabled="adminReviewSaving" placeholder="Reason for rejection or optional approval note" maxlength="5000">
                  </div>
                  <div class="col-md-2">
                    <button type="button" class="btn btn-primary btn-sm w-100" :class="adminDecisionIsSaved(item) ? 'btn-success' : 'btn-primary'" :disabled="adminReviewSaving || !item.reviewid || adminDecisionIsSaved(item)" @click="saveAdminReviewDecision(item)">{{ adminReviewSaving && adminSavingReviewId === item.reviewid ? 'Saving...' : adminDecisionIsSaved(item) ? 'Saved' : 'Save Decision' }}</button>
                  </div>
                </div>
                <div v-if="adminDecisionErrors[item.reviewid]" class="alert alert--warning mt-2 mb-0" role="alert">{{ adminDecisionErrors[item.reviewid] }}</div>
                <div v-else-if="item.admin_notes" class="small"><strong>Admin notes:</strong> {{ item.admin_notes }}</div>
              </div>
            </div>
            <div v-if="!filteredAdminReviewItems.length" class="alert alert-secondary">No matching equipment.</div>
            <div v-if="adminReviewLab.review_status === 'submitted'" class="border-top pt-3">
              <label class="form-label small">Lab-level revision notes</label>
              <textarea class="form-control form-control-sm" v-model="adminRevisionNotes" rows="2" maxlength="5000" placeholder="Required if requesting revision"></textarea>
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2">
                <button class="btn btn-primary btn-sm" type="button" :disabled="adminReviewSaving" @click="submitAdminReviewAction('request_revision')">Request Revision</button>
                <button class="btn btn-primary btn-sm" type="button" :disabled="adminReviewSaving || !adminReviewItems.length || adminReviewItems.some(i => i.admin_status !== 'approved' && i.admin_status !== 'rejected')" @click="submitAdminReviewAction('acknowledge')">Acknowledge Lab Review</button>
              </div>
              <div v-if="adminRevisionError" class="alert alert--error mt-2 mb-0 py-2" role="alert">{{ adminRevisionError }}</div>
              <div v-if="adminRevisionSuccess" class="alert alert--success mt-2 mb-0 py-2" role="alert">
                <i class="fa-solid fa-circle-check me-1"></i>{{ adminRevisionSuccess }}
              </div>
              <div class="small text-muted mt-2">Save a decision for every equipment record before acknowledging. Rejected corrections will not be applied to master equipment.</div>
            </div>
          </template>
          <template v-else-if="adminReviewLab && adminReviewStage === 'reconciliation'">
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div><strong>{{ adminReviewLab.lab_name }}</strong> — {{ adminReviewLab.department_name }}<div class="small text-muted">Lab review acknowledged. Apply approved corrections below after checking the differences.</div></div>
              <button type="button" class="btn btn-primary btn-sm" @click="adminReviewStage = 'review'"><i class="fa-solid fa-arrow-left me-1"></i>Review details</button>
            </div>
            <div v-if="reconciliationLoading" class="text-center py-4"><i class="fa-solid fa-spinner fa-spin me-2"></i>Loading reconciliation...</div>
            <div v-else-if="reconciliationError" class="alert alert--error">{{ reconciliationError }}</div>
            <template v-else>
              <div class="alert alert--info py-2">Only explicit PI/LabAdmin corrections approved by the administrator can update master equipment. Campus import differences are never applied. Retirement, lost equipment and rejected corrections remain for manual handling.</div>
              <div class="d-flex flex-wrap gap-2 mb-3">
                <span class="badge bg-secondary">Unchanged: {{ reconciliationUnchanged.length }}</span>
                <span class="badge bg-primary">Changed / Manual Review: {{ reconciliationChanged.length }}</span>
              </div>
              <div v-if="reconciliationApplySuccess" class="alert alert--success py-2" role="status">{{ reconciliationApplySuccess }}</div>
              <div v-if="retirementSuccess" class="alert alert--success py-2" role="status">{{ retirementSuccess }}</div>
              <div v-if="reconciliationApplyError" class="alert alert--error py-2" role="alert">{{ reconciliationApplyError }}</div>
              <h4 class="fs-6 mt-4">Changed / Manual Review ({{ reconciliationChanged.length }})</h4>
              <div v-if="!reconciliationChanged.length" class="small text-muted">No changed equipment.</div>
              <div v-for="item in reconciliationChanged" :key="'changed-'+item.cycle_equipmentid" class="card mb-3">
                <div class="card-header d-flex flex-wrap justify-content-between gap-2 align-items-center"><strong>{{ item.ucop_tag }} — {{ item.asset_description || 'Equipment' }}</strong><span class="badge" :class="item.reconciliationCategory === 'manual_review' ? 'bg-warning text-dark' : item.reconciliationCategory === 'already_applied' ? 'bg-secondary' : 'bg-success'">{{ item.reconciliationDisposition === 'retired' && retirementStatuses[item.cycle_equipmentid]?.status === 'pending_retirement' ? 'Retirement pending' : item.reconciliationDisposition === 'retired' && retirementStatuses[item.cycle_equipmentid]?.status === 'rejected' ? 'Retirement rejected' : item.reconciliationCategory === 'manual_review' ? 'Manual review required' : item.reconciliationCategory === 'already_applied' ? 'Already reconciled' : 'Approved correction' }}</span></div>
                <div class="card-body">
                  <div v-if="item.admin_status === 'rejected'" class="small text-danger mb-2">Administrator rejected this equipment review. No corrections will be applied.</div>
                  <div v-if="item.reconciliationDisposition && item.reconciliationDisposition !== 'none'" class="small color-poppy mb-2"><strong>Disposition:</strong> {{ reconciliationLabel(item.reconciliationDisposition) }} — handle separately.</div>
                  <div v-if="item.reconciliationStatus === 'unable_to_locate'" class="small color-poppy mb-2">Equipment could not be located; manual follow-up required.</div>
                  <div v-if="item.reconciliationChanges && Object.keys(item.reconciliationChanges).length" class="table-responsive"><table class="table table-sm table-bordered mb-0"><thead><tr><th>Field</th><th>Current master</th><th>Proposed correction</th></tr></thead><tbody><tr v-for="(change, field) in item.reconciliationChanges" :key="field"><td>{{ formatDifferenceField(field) }}</td><td>{{ reconciliationDisplayValue(field, change.current) }}</td><td>{{ reconciliationDisplayValue(field, change.proposed) }}</td></tr></tbody></table></div>
                  <div v-else class="small text-muted">No eligible master-field changes; review the disposition or decision above.</div>
                  <div v-if="item.review_notes" class="small mt-2"><strong>Lab notes:</strong> {{ item.review_notes }}</div>
                  <div v-if="item.evidence_count" class="small mt-2"><strong>Retirement evidence:</strong><a v-for="file in (item.retirement_evidence_files || [])" :key="file.id" :href="baseurl + '/inventory-retirement-file-download.php?id=' + encodeURIComponent(file.id)" class="ms-2" target="_blank" rel="noopener noreferrer">{{ file.original_name }}</a></div>
                  <div v-if="item.reconciliationDisposition === 'retired' && item.admin_status === 'approved'" class="border-top mt-3 pt-3">
                    <h5 class="fs-6">Retirement processing</h5>
                    <div v-if="retirementStatuses[item.cycle_equipmentid]?.status === 'applied'" class="alert alert--success py-2">Retirement completed; master inventory updated.</div>
                    <div v-if="retirementStatuses[item.cycle_equipmentid]?.status === 'pending_retirement'" class="alert alert--warning py-2">Master equipment is marked pending retirement. Campus processing can continue into future cycles. Original cycle: {{ retirementStatuses[item.cycle_equipmentid]?.retirement_requested_cycleid || this.id }}.</div>
                    <div v-if="retirementStatuses[item.cycle_equipmentid]?.status === 'rejected'" class="alert alert--warning py-2">Retirement request rejected. A new lab review is required to change this decision.</div>
                    <template v-if="!(['applied','rejected'].includes(retirementStatuses[item.cycle_equipmentid]?.status)) && (cycle?.status === 'in_progress' || (retirementStatuses[item.cycle_equipmentid]?.status === 'pending_retirement' && Number(retirementStatuses[item.cycle_equipmentid]?.retirement_requested_cycleid) === Number(id)))">
                      <label class="input-label">Decision</label>
                      <select v-model="retirementDecisions[item.cycle_equipmentid]" :disabled="retirementSavingId !== null">
                        <option v-if="cycle?.status === 'in_progress'" value="pending_retirement">Mark pending retirement (updates master; carries into future cycles)</option>
                        <option value="completed">Retirement completed by campus — update master</option>
                        <option v-if="cycle?.status === 'in_progress'" value="rejected">Retirement request rejected</option>
                      </select>
                      <label class="input-label mt-2">Administrator notes / campus confirmation reference</label>
                      <textarea class="form-control" rows="2" maxlength="5000" v-model="retirementNotes[item.cycle_equipmentid]" placeholder="Required when completed or rejected" :disabled="retirementSavingId !== null"></textarea>
                      <div v-if="retirementErrors[item.cycle_equipmentid]" class="alert alert--error mt-2 py-2">{{ retirementErrors[item.cycle_equipmentid] }}</div>
                      <button type="button" class="btn btn-primary btn-sm mt-2" :disabled="retirementSavingId !== null || (retirementDecisions[item.cycle_equipmentid] !== 'pending_retirement' && !(retirementNotes[item.cycle_equipmentid] || '').trim())" @click="saveRetirementDecision(item)">
                        <i v-if="retirementSavingId === item.cycle_equipmentid" class="fa-solid fa-spinner fa-spin me-1"></i>
                        {{ retirementSavingId === item.cycle_equipmentid ? 'Saving...' : retirementDecisions[item.cycle_equipmentid] === 'completed' ? 'Complete Retirement & Update Master' : 'Save Retirement Decision' }}
                      </button>
                      <div class="small text-muted mt-2">Pending retirement immediately sets the internal master status and preserves the originating cycle across future imports. Campus-confirmed completion sets the final retired status and retirement date. Disposal code remains unchanged.</div>
                    </template>
                  </div>
                </div>
              </div>
              <h4 class="fs-6 mt-3">Unchanged ({{ reconciliationUnchanged.length }})</h4>
              <div v-if="!reconciliationUnchanged.length" class="small text-muted mb-3">No unchanged equipment.</div>
              <div v-for="item in reconciliationUnchanged" :key="'unchanged-'+item.cycle_equipmentid" class="border rounded p-2 mb-2 d-flex flex-wrap justify-content-between gap-2"><strong>{{ item.ucop_tag }}</strong><span class="text-muted">{{ item.asset_description || 'No description' }}</span><span class="badge bg-secondary">No correction needed</span></div>
            </template>
          </template>
        </div>
        <div class="modal-footer">
          <button v-if="cycle?.status === 'in_progress' && adminReviewStage === 'reconciliation' && reconciliationReadyCount > 0" type="button" class="btn btn-primary btn-sm" :disabled="reconciliationApplying || reconciliationLoading || !!reconciliationError" @click="applyAdminReconciliation"><i class="fa-solid fa-check-double me-1"></i>{{ reconciliationApplying ? 'Applying...' : 'Apply Approved Changes (' + reconciliationReadyCount + ')' }}</button>
          <button v-if="adminReviewLab?.review_status === 'approved' && adminReviewStage === 'review'" type="button" class="btn btn-primary btn-sm" @click="showAdminReconciliation" :disabled="adminReviewSaving"><i class="fa-solid fa-code-compare me-1"></i>Reconciliation</button>
          <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" :disabled="adminReviewSaving">Close</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Department-level DocuSign certification -->
  <div class="modal fade" id="modal-custodial-certification" tabindex="-1" aria-labelledby="modal-custodial-certification-label" aria-hidden="true">
    <div class="modal-dialog modal-xl modal-dialog-scrollable"><div class="modal-content">
      <div class="modal-header"><h3 class="modal-title fs-5" id="modal-custodial-certification-label">Custodial Certification — {{ certificationDepartment?.department || '' }}</h3><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
      <div class="modal-body">
        <div v-if="certificationLoading" class="text-center py-4"><i class="fa-solid fa-spinner fa-spin me-2"></i>Loading custodial codes...</div>
        <template v-else>
          <div v-if="certificationError" class="alert alert--error">{{ certificationError }}</div>
          <div v-if="certificationSuccess" class="alert alert--success">{{ certificationSuccess }}</div>
          <div class="alert alert--info">DocuSign certification is independent of outstanding lab reviews and reconciliations. Review unresolved equipment counts before sending a form. The Department Head and Asset Representative must sign.</div>
          <div v-if="!certificationCodes.length" class="alert alert-secondary">No equipment assigned to custodial codes in this department for this cycle.</div>
          <div v-else class="table-responsive"><table class="table table-striped align-middle">
            <thead><tr><th>Custodial code</th><th>Asset Representative</th><th>Equipment</th><th>Outstanding</th><th>Rejected</th><th>DocuSign status</th><th>Actions</th></tr></thead>
            <tbody><tr v-for="code in certificationCodes" :key="code.custodial_codeid">
              <td>{{ code.custodial_code }}</td><td>{{ code.asset_rep_name || 'Not assigned' }}</td><td>{{ code.equipment_count }}</td><td>{{ code.outstanding_equipment }}</td><td>{{ code.rejected_equipment }}</td>
              <td><span class="badge" :class="code.certification?.status === 'completed' ? 'bg-success' : code.certification?.status === 'sent' ? 'bg-info text-dark' : code.certification?.status === 'declined' ? 'bg-danger' : 'bg-secondary'">{{ code.certification?.status || 'Not generated' }}</span></td>
              <td><button v-if="!['sent','generating','completed'].includes(code.certification?.status)" type="button" class="btn btn-primary btn-sm" :disabled="certificationSending || !code.asset_rep_valid" @click="generateCustodialCertification(code)"><i class="fa-solid fa-file-signature me-1"></i>Generate Form</button>
                <button v-if="code.certification?.has_document" type="button" class="btn btn-outline-primary btn-sm" @click="viewCustodialCertification(code)"><i class="fa-solid fa-file-pdf me-1"></i>View PDF</button>
                <div v-if="!code.asset_rep_valid"><small class="text-danger">Assign an Asset Rep with an email.</small></div>
              </td>
            </tr></tbody>
          </table></div>
          <div v-if="certificationCodes.length && !certificationGenerateAllAllowed" class="small color-poppy">{{ certificationGenerateAllReason }}</div>
        </template>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-primary btn-sm" :disabled="certificationLoading || certificationSending || !certificationGenerateAllAllowed || certificationCodes.some(c => ['sent','generating','completed'].includes(c.certification?.status))" @click="generateCustodialCertification(null)"><i class="fa-solid fa-file-circle-plus me-1"></i>{{ certificationSending ? 'Sending...' : 'Generate All Custodial Codes' }}</button>
        <button type="button" class="btn btn-primary btn-sm" :disabled="certificationLoading || certificationSending" @click="loadCustodialCertification"><i class="fa-solid fa-arrows-rotate me-1"></i>Refresh</button>
        <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal">Close</button>
      </div>
    </div></div>
  </div>
  <!-- Modal Assign / Reassign Equipment -->
  <div v-if="accessLevels.level2" class="modal fade" id="modal-assign-equipment" tabindex="-1" aria-labelledby="modal-assign-equipment-label" aria-hidden="true">
    <div class="modal-dialog modal-lg">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-assign-equipment-label"><i class="fa-solid fa-arrows-rotate me-2"></i>{{ assignmentEquipmentCount > 1 ? 'Bulk Assign / Reassign Equipment' : 'Assign / Reassign Equipment' }}</h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close" :disabled="assignmentSaving"></button>
        </div>
        <form @submit.prevent="saveEquipmentAssignment">
          <div class="modal-body">
            <div v-if="assignmentError" class="alert alert--error">{{ assignmentError }}</div>
            <div v-if="assignmentSuccess" class="alert alert--success"><i class="fa-solid fa-circle-check me-2"></i>{{ assignmentSuccess }}</div>
            <div v-if="assignmentLoading" class="text-center py-3">
              <i class="fa-solid fa-spinner fa-spin me-2"></i>Loading eligible labs...
            </div>
            <div v-else-if="!assignmentSuccess">
              <div class="row mb-3">
                <div class="col-md-6">
                  <strong>Department:</strong>
                  <div>{{ assignmentDepartment?.department || '—' }}</div>
                </div>
                <div class="col-md-6">
                  <strong>Equipment Selected:</strong>
                  <div>{{ assignmentEquipmentCount }}</div>
                </div>
              </div>
              <div v-if="selectedRecord" class="card mb-3">
                <div class="card-body">
                  <div><strong>UCOP Tag:</strong> {{ selectedRecord.ucop_tag }}</div>
                  <div><strong>Description:</strong> {{ selectedRecord.asset_description || '—' }}</div>
                  <div><strong>Serial Number:</strong> {{ selectedRecord.serial_number || '—' }}</div>
                </div>
              </div>
              <div v-else-if="assignmentEquipmentCount > 1" class="alert alert-secondary py-2">
                <i class="fa-solid fa-layer-group me-1"></i>
                All {{ assignmentEquipmentCount }} selected equipment records will be assigned to the same lab and responsible person.
              </div>
              <div class="row">
                <div class="col-md-12 mb-3">
                  <label for="assignmentDepartment" class="input-label required">Destination Department:</label>
                  <select id="assignmentDepartment" v-model="assignmentDestinationDepid" @change="onAssignmentDepartmentChange" required>
                    <option value="">Select Department</option>
                    <option v-for="department in assignmentDepartments" :key="department.id" :value="String(department.id)">{{ department.department }}</option>
                  </select>
                  <small v-if="assignmentDepartment && Number(assignmentDestinationDepid) !== Number(assignmentDepartment.id)" class="color-poppy"><i class="fa-solid fa-arrow-right-arrow-left me-1"></i>Interdepartmental transfer. Equipment will remain in the source inventory cycle until certification and reconciliation.</small>
                </div>
                <div class="col-md-12 mb-3">
                  <label for="assignmentLab" class="input-label required">Assign to Lab:</label>
                  <select id="assignmentLab" v-model="assignmentLabid" @change="onAssignmentLabChange" required>
                    <option value="">Select Lab</option>
                    <option v-for="lab in assignmentLabs" :key="lab.labid" :value="String(lab.labid)">{{ lab.lab_name }}</option>
                  </select>
                  <small class="text-muted">Only labs associated with the selected destination department are listed.</small>
                </div>
                <div class="col-md-12 mb-3">
                  <label for="assignmentPi" class="input-label required">Responsible Person:</label>
                  <select id="assignmentPi" v-model="assignmentPiUserid" :disabled="!assignmentLabid" required>
                    <option value="">Select Responsible Person</option>
                    <option v-for="person in assignmentResponsiblePeople" :key="person.userid" :value="String(person.userid)">{{ person.name }} ({{ person.role === 'PI' ? 'Lab PI' : 'Lab Manager' }})</option>
                  </select>
                  <small class="text-muted">The lab PI is selected automatically. You may choose a Lab Manager instead.</small>
                </div>
                <div class="col-md-12">
                  <label for="assignmentNotes" class="input-label">Notes (Optional):</label>
                  <textarea id="assignmentNotes" class="form-control" rows="3" maxlength="5000" v-model="assignmentNotes" placeholder="Reason for assigning or reassigning this equipment"></textarea>
                </div>
              </div>
              <div class="text-muted mt-3">
                <i class="fa-solid fa-circle-info me-1"></i>
                Assignments made here will update only this inventory cycle. The equipment master list will not be modified until the certification and reconciliation process.
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button v-if="assignmentSuccess" type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal">Close</button>
            <template v-else>
              <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" :disabled="assignmentSaving">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm" :disabled="!canSaveAssignment"><i v-if="assignmentSaving" class="fa-solid fa-spinner fa-spin me-1"></i>{{ assignmentSaving ? 'Saving...' : assignmentEquipmentCount > 1 ? 'Assign ' + assignmentEquipmentCount + ' Equipment' : 'Save Assignment' }}</button>
            </template>
          </div>
        </form>
      </div>
    </div>
  </div>
  <!-- Lab Notification Modal -->
  <div class="modal fade" id="modal-lab-notification" tabindex="-1" aria-labelledby="modal-lab-notification-label" aria-hidden="true">
    <div class="modal-dialog modal-lg">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title fs-5" id="modal-lab-notification-label">
            <i class="fa-solid fa-envelope me-1"></i>Lab Inventory Notification
          </h3>
          <button type="button" class="btn-close" data-bs-dismiss="modal" :disabled="notificationSending" aria-label="Close"></button>
        </div>
        <div class="modal-body">
          <div v-if="notificationError" class="alert alert--error">{{ notificationError }}</div>
          <div v-if="notificationSuccess" class="alert alert--success">
            <i class="fa-solid fa-circle-check me-2"></i>
            {{ notificationSuccess }}
          </div>
          <div v-if="notificationLoading" class="text-center py-3"><i class="fa-solid fa-spinner fa-spin me-2"></i>Loading notification details...</div>
          <template v-else-if="notificationPreview && !notificationSuccess">
            <span>
              <strong>Lab: </strong>{{ notificationPreview.lab_name }} ({{ notificationPreview.department_name }})<br/>
              <strong>Cycle: </strong>{{ notificationPreview.cycle_name }}<br/>
              <strong>Equipment: </strong>{{ notificationPreview.equipment_count }} record(s)<br/>
              <strong>Deadline: </strong>{{ convertDateFormat(notificationPreview.deadline, 'date') || 'Not specified' }}<br/>
              <strong>Last sent: </strong>{{ notificationPreview.last_sent_at ? formatNotificationDate(notificationPreview.last_sent_at, 'numeric') : 'Never' }}<br/>
              <span v-if="notificationPreview.next_send_at"><strong>Next eligible send: </strong>{{ formatNotificationDate(notificationPreview.next_send_at, 'numeric') }}</span><br/>
            </span>
            <h6>Recipients</h6>
            <ul v-if="notificationPreview.recipients.length">
              <li v-for="recipient in notificationPreview.recipients" :key="recipient.email">{{ recipient.name }} — {{ recipient.email }}</li>
            </ul>
            <p v-else class="text-danger">No active recipients with valid email addresses.</p>
            <div v-if="notificationPreview.reason" class="alert alert--warning">
              {{ notificationPreview.reason }}
            </div>
            <p class="small text-muted">The notification includes the equipment list and a secure portal link. Emails are sent individually to the listed recipients.</p>
          </template>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal" :disabled="notificationSending">Close</button>
          <button v-if="!notificationSuccess" type="button" class="btn btn-primary btn-sm" :disabled="notificationLoading || notificationSending || !notificationPreview?.can_send" @click="sendLabNotification">
            <i v-if="notificationSending" class="fa-solid fa-spinner fa-spin me-1"></i>
            {{ notificationSending ? 'Sending...' : notificationPreview?.is_first_send ? 'Send Notification' : 'Resend Notification' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios';
import { globalMixin } from '../mixins/globalMixin.js';
import AppStatus from './parts/AppStatus.vue';
export default {
  components: {
    AppStatus
  },
  mixins: [globalMixin],
  name: 'InventoryCycleDetails',
  props: {
    id: {
      type: String,
      required: true
    }
  },

  directives: {
    indeterminate: {
      mounted(el, binding) {
        el.indeterminate = Boolean(binding.value);
      },
      updated(el, binding) {
        el.indeterminate = Boolean(binding.value);
      }
    }
  },

  watch: {
    id() {
      this.resetFilters();
      this.getCycleDetails();
    },
    searchTextLab() {
      this.expandedLabs = {};
      this.selectedEquipmentIds = [];
    },
    searchTextImportStatus() {
      this.expandedLabs = {};
      this.selectedEquipmentIds = [];
    },
    searchTextDep() {
      this.searchTextLab = '';
      this.expandedLabs = {};
      this.selectedEquipmentIds = [];
    }
  },

  data: function() {
    return {
      cycle: null,
      importingInv: false,
      importProgress: 0,
      importStage: '',
      importReport: null,
      inventorySummary: { total: 0, new: 0, changed: 0, unchanged: 0, unassigned: 0 },
      expandedLabs: {},
      selectedEquipment: null,
      searchTextDep: '',
      searchTextLab: '',
      searchTextImportStatus: '',
      canReimport: false,
      buildings: [],
      rooms: [],
      assignmentDepartment: null,
      assignmentEquipmentIds: [],
      assignmentLabs: [],
      assignmentLabid: '',
      assignmentPiUserid: '',
      assignmentNotes: '',
      assignmentLoading: false,
      assignmentSaving: false,
      assignmentError: '',
      selectedEquipmentIds: [],
      assignmentDestinationDepid: '',
      assignmentDepartments: [],
      assignmentSuccess: '',
      notificationLab: null,
      notificationPreview: null,
      notificationLoading: false,
      notificationSending: false,
      notificationError: '',
      notificationSuccess: '',
      adminReviewLab: null,
      adminReviewItems: [],
      adminReviewDecisions: {},
      adminReviewLoading: false,
      adminReviewSaving: false,
      adminReviewError: '',
      adminReviewSuccess: '',
      adminReviewSearch: '',
      adminReviewFilter: 'all',
      adminRevisionNotes: '',
      adminExpandedEquipment: null,
      adminBulkNotes: '',
      adminFeedback: {message:'', type:'success'},
      adminSavedDecisions: {},
      adminDecisionErrors: {},
      adminSavingReviewId: null,
      adminRevisionSuccess: '',
      adminRevisionError: '',
      adminReviewStage: 'review', reconciliationItems: [], reconciliationLoading: false, reconciliationError: '', reconciliationApplying: false, reconciliationApplyError: '', reconciliationApplySuccess: '', retirementSavingId: null, retirementDecisions: {}, retirementNotes: {}, retirementErrors: {}, retirementSuccess: '', retirementStatuses: {},
      reconciledLabIds: [],
      certificationDepartment: null, certificationCodes: [], certificationLoading: false, certificationError: '', certificationSuccess: '', certificationSending: false, certificationGenerateAllAllowed: false, certificationGenerateAllReason: '',
    }
  },

  mounted: function(){
    this.getCycleDetails();
  },
  methods: {
    reconciliationLabel(value) { return String(value || '—').replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase()); },
    async showAdminReconciliation() {
      if (!this.adminReviewLab || this.adminReviewLab.review_status !== 'approved') return;
      this.adminReviewStage = 'reconciliation';
      this.retirementDecisions = {}; this.retirementNotes = {}; this.retirementErrors = {};
      this.reconciliationItems = []; this.reconciliationError = ''; this.reconciliationLoading = true;
      try {
        const response = await axios.post(this.baseurl + '/inventory-cycle-reconciliation-preview.php', {cycleid:Number(this.id),readToken:this.readToken});
        this.reconciliationItems = (response.data.equipment || []).filter(item => Number(item.cycle_labid) === Number(this.adminReviewLab.id));
        const statusResponse = await axios.post(this.baseurl + '/inventory-cycle-retirement-status.php', {cycleid:Number(this.id),cycle_labid:Number(this.adminReviewLab.id),readToken:this.readToken});
        this.retirementStatuses = {};
        for (const row of (statusResponse.data.records || [])) this.retirementStatuses[row.cycle_equipmentid] = row;
        for (const item of this.adminReviewItems) {
          this.retirementDecisions[item.cycle_equipmentid] = this.cycle?.status === 'in_progress' ? 'pending_retirement' : 'completed';
          this.retirementNotes[item.cycle_equipmentid] = this.retirementStatuses[item.cycle_equipmentid]?.error_message || '';
        }
      } catch (error) { this.reconciliationError = error.response?.data?.message || error.message; }
      finally { this.reconciliationLoading = false; }
    },
    async saveRetirementDecision(item) {
      const id = Number(item.cycle_equipmentid);
      const decision = this.retirementDecisions[id] || 'pending_retirement';
      const notes = (this.retirementNotes[id] || '').trim();
      this.retirementErrors[id] = '';
      if (decision !== 'pending_retirement' && !notes) { this.retirementErrors[id] = 'Enter administrator notes or a campus reference.'; return; }
      if (decision === 'completed' && !window.confirm('Campus retirement completed? This will immediately update the master equipment record and record an audit entry.')) return;
      this.retirementSavingId = id;
      this.retirementSuccess = '';
      try {
        const result = await axios.post(this.baseurl + '/inventory-cycle-retirement-decision.php', {
          cycleid: Number(this.id), cycle_labid: Number(this.adminReviewLab.id), cycle_equipmentid: id, decision, notes
        });
        await this.showAdminReconciliation();
        await this.getCycleDetails();
        this.retirementSuccess = result.data.message || 'Retirement decision saved.';
      } catch (error) {
        this.retirementErrors[id] = error.response?.data?.message || error.message || 'Unable to save retirement decision.';
      } finally { this.retirementSavingId = null; }
    },
    async applyAdminReconciliation() {
      if (!this.adminReviewLab || this.reconciliationApplying || this.reconciliationReadyCount < 1) return;
      const count = this.reconciliationReadyCount;
      if (!window.confirm(`Apply ${count} approved equipment correction(s) to the master inventory? This action is audited and cannot be undone automatically.`)) return;
      this.reconciliationApplying = true;
      this.reconciliationApplyError = '';
      this.reconciliationApplySuccess = '';
      try {
        const result = await axios.post(this.baseurl + '/inventory-cycle-reconciliation-apply.php', {
          cycleid: Number(this.id), cycle_labid: Number(this.adminReviewLab.id)
        });
        this.reconciliationApplySuccess = result.data.message +
          ` Manual review: ${result.data.manual || 0}; previously processed: ${result.data.already_processed || 0}.`;
        await this.showAdminReconciliation();
        await this.getCycleDetails();
      } catch (error) {
        this.reconciliationApplyError = error.response?.data?.message || error.message || 'Reconciliation failed.';
      } finally {
        this.reconciliationApplying = false;
      }
    },
    async openCustodialCertification(department) {
      this.certificationDepartment = department;
      this.certificationCodes = []; this.certificationError = ''; this.certificationSuccess = '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('modal-custodial-certification')).show();
      await this.loadCustodialCertification();
    },
    async loadCustodialCertification() {
      if (!this.certificationDepartment) return;
      this.certificationLoading = true; this.certificationError = '';
      try {
        const params = {cycleid:Number(this.id),depid:Number(this.certificationDepartment.id),readToken:this.readToken};
        const [summary, status] = await Promise.all([
          axios.post(this.baseurl + '/inventory-cycle-custodial-summary.php', params),
          axios.post(this.baseurl + '/inventory-certification-status.php', params)
        ]);
        const details = new Map((status.data.codes || []).map(c => [Number(c.id),c]));
        this.certificationCodes = (summary.data.custodial_codes || [])
          .filter(c => Number(c.depid) === Number(this.certificationDepartment.id))
          .map(c => ({...c,...(details.get(Number(c.custodial_codeid)) || {})}));
        this.certificationGenerateAllAllowed = status.data.generate_all_allowed === true;
        this.certificationGenerateAllReason = status.data.generate_all_reason || 'Combined certification is unavailable.';
      } catch (error) { this.certificationError = error.response?.data?.message || error.message || 'Unable to load certification.'; }
      finally { this.certificationLoading = false; }
    },
    async generateCustodialCertification(code) {
      if (this.certificationSending || !this.certificationDepartment) return;
      const all = !code;
      const message = all
        ? `Send one DocuSign certification for all ${this.certificationCodes.length} custodial codes in ${this.certificationDepartment.department}?`
        : `Send a DocuSign certification for custodial code ${code.custodial_code}?`;
      if (!window.confirm(message + '\n\nThe Department Head and Asset Representative will be asked to sign.')) return;
      this.certificationSending = true; this.certificationError = ''; this.certificationSuccess = '';
      try {
        const response = await axios.post(this.baseurl + '/inventory-certification-generate.php', {
          cycleid:Number(this.id), depid:Number(this.certificationDepartment.id),
          custodial_codeid:code ? Number(code.custodial_codeid) : null, all
        });
        this.certificationSuccess = response.data.message || 'DocuSign initiated.';
        await this.loadCustodialCertification();
      } catch (error) { this.certificationError = error.response?.data?.message || error.message || 'Unable to send DocuSign.'; }
      finally { this.certificationSending = false; }
    },
    viewCustodialCertification(code) {
      if (!code.certification?.has_document) return;
      window.open(this.baseurl + '/inventory-certification-download.php?id=' + encodeURIComponent(code.certification.id), '_blank', 'noopener,noreferrer');
    },
    toggleAdminEquipment(id) { this.adminExpandedEquipment = this.adminExpandedEquipment === id ? null : id; },
    showAdminFeedback(message, type = 'success') {
      // Keep lab-level errors visible; individual decisions use their own inline feedback.
      if (type === 'error') this.adminReviewError = String(message || 'Unknown error');
    },
    adminDecisionSignature(decision) {
      return JSON.stringify([decision?.status || 'pending', decision?.notes || '']);
    },
    adminDecisionIsSaved(item) {
      if (!item.reviewid) return false;
      const id = item.reviewid;
      return this.adminSavedDecisions[id] === this.adminDecisionSignature(this.adminReviewDecisions[id]);
    },
    async bulkAdminReviewDecision(status) {
      const notes = status === 'rejected' ? this.adminBulkNotes.trim() : '';
      if (status === 'rejected' && !notes) { this.showAdminFeedback('Enter a reason before rejecting all equipment.', 'error'); return; }
      if (!window.confirm((status === 'approved' ? 'Approve' : 'Reject') + ' every equipment review in this lab? This will overwrite existing decisions.')) return;
      this.adminReviewSaving = true;
      try {
        const response = await axios.post(this.baseurl + '/inventory-lab-admin-review-action.php', {cycleid:Number(this.id),cycle_labid:Number(this.adminReviewLab.id),action:'bulk_decision',status,notes});
        await this.loadAdminReview(this.adminReviewLab.id);
        this.showAdminFeedback(response.data.message || 'Decisions saved.');
      } catch (error) { this.showAdminFeedback(error.response?.data?.message || error.message, 'error'); }
      finally { this.adminReviewSaving = false; }
    },
    adminReviewLabel(value) { return String(value || '—').replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase()); },
    adminReviewFields(item) {
      const fields = ['asset_description','serial_number','manufacturer','model','condition_code','buildingid','roomid','pi_userid'];
      return [...new Set([...fields, ...Object.keys(item.proposed_values || {}).filter(k => !fields.includes(k))])];
    },
    adminReviewValue(item, field, source) {
      const map = source === 'system' ? item.system_snapshot : source === 'campus' ? item.campus_snapshot : item.certified_values;
      const value = map && Object.prototype.hasOwnProperty.call(map, field) ? map[field] : null;
      if (value === null || value === undefined || value === '') return '—';
      if (source === 'certified' && item.certified_display && Object.prototype.hasOwnProperty.call(item.certified_display,field)) return item.certified_display[field];
      if (source === 'system' && item.system_display && Object.prototype.hasOwnProperty.call(item.system_display,field)) return item.system_display[field];
      if (source === 'campus' && item.campus_display && Object.prototype.hasOwnProperty.call(item.campus_display,field)) return item.campus_display[field];
      return typeof value === 'object' ? JSON.stringify(value) : String(value);
    },
    adminReviewDisplayValue(item, field, source) {
      const map = source === 'system' ? item.system_snapshot : source === 'campus' ? item.campus_snapshot : item.certified_values;
      const value = map && Object.prototype.hasOwnProperty.call(map, field) ? map[field] : null;
      if (field === 'buildingid' && value !== null && value !== undefined && value !== '') {
        // Campus snapshot may contain the campus building code rather than our local ID.
        const building = this.buildings.find(b => String(b.id) === String(value) || String(b.code).toLowerCase() === String(value).toLowerCase());
        return building ? `${building.building} (${building.code})` : String(value);
      }
      if (field === 'roomid' && value !== null && value !== undefined && value !== '') {
        return this.getRoomName(value);
      }
      return this.adminReviewValue(item, field, source);
    },
    isLabReconciled(lab) {
      return lab.review_status === 'approved' && this.reconciledLabIds.includes(Number(lab.cycle_labid));
    },
    async refreshReconciledLabs() {
      this.reconciledLabIds = [];
      if (!this.accessLevels.level2 || !this.authenticated || !this.cycle?.id) return;
      try {
        const response = await axios.post(this.baseurl + '/inventory-cycle-reconciliation-preview.php', {
          cycleid: Number(this.cycle.id), readToken: this.readToken
        });
        const byLab = new Map();
        for (const item of (response.data.equipment || [])) {
          const id = Number(item.cycle_labid);
          if (!byLab.has(id)) byLab.set(id, []);
          byLab.get(id).push(item);
        }
        const complete = [];
        for (const department of this.departments) {
          for (const lab of (department.labs || [])) {
            if (lab.review_status !== 'approved') continue;
            const items = byLab.get(Number(lab.cycle_labid)) || [];
            if (items.length > 0 && items.length === Number(lab.equipment_count) &&
                items.every(item => ['no_changes', 'already_applied'].includes(item.classification))) {
              complete.push(Number(lab.cycle_labid));
            }
          }
        }
        this.reconciledLabIds = complete;
      } catch (error) {
        // No completion badge when reconciliation cannot be verified.
        console.warn('Unable to determine reconciled labs', error);
      }
    },
    adminCertifiedDiffers(item, field) {
      return Object.prototype.hasOwnProperty.call(item.proposed_values || {}, field);
    },
    async openAdminReview(lab) {
      this.adminReviewStage = 'review'; this.reconciliationItems = []; this.reconciliationError = ''; this.reconciliationApplyError = ''; this.reconciliationApplySuccess = ''; this.retirementSuccess = '';
      this.adminReviewLab = null; this.adminReviewItems = []; this.adminReviewError = ''; this.adminReviewSuccess = '';
      this.adminReviewSearch = ''; this.adminReviewFilter = 'all'; this.adminRevisionNotes = ''; this.adminExpandedEquipment = null; this.adminBulkNotes = ''; this.adminFeedback.message = ''; this.adminSavedDecisions = {}; this.adminDecisionErrors = {};
      const el = document.getElementById('modal-lab-admin-review');
      if (el) bootstrap.Modal.getOrCreateInstance(el).show();
      await this.loadAdminReview(lab.cycle_labid);
    },
    async loadAdminReview(cycleLabid) {
      this.adminReviewLoading = true; this.adminReviewError = '';
      try {
        const result = await axios.post(this.baseurl + '/inventory-lab-admin-review-get.php', {cycleid: Number(this.id), cycle_labid: Number(cycleLabid), readToken: this.readToken});
        this.adminReviewLab = result.data.lab;
        this.adminReviewItems = result.data.equipment || [];
        this.adminReviewDecisions = {};
        this.adminSavedDecisions = {};
        this.adminDecisionErrors = {};
        for (const item of this.adminReviewItems) {
          if (!item.reviewid) continue;
          const decision = {status: item.admin_status || 'pending', notes: item.admin_notes || ''};
          this.adminReviewDecisions[item.reviewid] = decision;
          if (decision.status === 'approved' || decision.status === 'rejected') {
            this.adminSavedDecisions[item.reviewid] = this.adminDecisionSignature(decision);
          }
        }
      } catch (error) { this.adminReviewError = error.response?.data?.message || error.message; this.showAdminFeedback(this.adminReviewError, 'error'); }
      finally { this.adminReviewLoading = false; }
    },
    async saveAdminReviewDecision(item) {
      const id = item.reviewid;
      const decision = this.adminReviewDecisions[id];
      if (!decision || this.adminDecisionIsSaved(item)) return;
      this.adminDecisionErrors[id] = '';
      if (decision.status === 'rejected' && !decision.notes.trim()) {
        this.adminDecisionErrors[id] = 'Please explain why this equipment review is rejected.';
        return;
      }
      // Capture the submitted values, so edits made after a response never appear saved by mistake.
      const submitted = {status: decision.status, notes: decision.notes};
      this.adminReviewSaving = true;
      this.adminSavingReviewId = id;
      try {
        await axios.post(this.baseurl + '/inventory-lab-admin-review-action.php', {
          cycleid: Number(this.id), cycle_labid: Number(this.adminReviewLab.id),
          reviewid: Number(id), action: 'save_decision', status: submitted.status, notes: submitted.notes
        });
        this.adminSavedDecisions[id] = this.adminDecisionSignature(submitted);
        item.admin_status = submitted.status;
        item.admin_notes = submitted.notes;
      } catch (error) {
        this.adminDecisionErrors[id] = error.response?.data?.message || error.message || 'Unable to save decision.';
      } finally {
        this.adminSavingReviewId = null;
        this.adminReviewSaving = false;
      }
    },
    async submitAdminReviewAction(action) {
      this.adminRevisionError = '';
      this.adminRevisionSuccess = '';
      if (action === 'request_revision' && !this.adminRevisionNotes.trim()) {
        this.adminRevisionError = 'Please enter revision notes before requesting a revision.';
        return;
      }
      const message = action === 'acknowledge' ? 'Acknowledge this lab review? This records approval without updating master equipment.' : 'Return this lab to the PI/LabAdmin for revision?';
      if (!window.confirm(message)) return;
      this.adminReviewSaving = true; this.adminReviewError = ''; this.adminReviewSuccess = '';
      try {
        const result = await axios.post(this.baseurl + '/inventory-lab-admin-review-action.php', {cycleid: Number(this.id), cycle_labid: Number(this.adminReviewLab.id), action, notes: this.adminRevisionNotes});
        await this.loadAdminReview(this.adminReviewLab.id);
        await this.getCycleDetails();
        this.showAdminFeedback(result.data.message);
        if (action === 'acknowledge') await this.showAdminReconciliation();
        if (action === 'request_revision') {
          this.adminRevisionSuccess =
          result.data.message || 'Revision successfully requested.';
        } else {
          this.adminReviewSuccess = result.data.message;
        }
      } catch (error) {
        const message = error.response?.data?.message || error.message;
        if (action === 'request_revision') {
          this.adminRevisionError = message;
        } else {
          this.adminReviewError = message;
        }
      } finally {
        this.adminReviewSaving = false;
      }
    },
    getCycleDetails() {
      this.loading = true;
      this.screenmsg = '';
      return axios.post(this.baseurl + '/inventory-cycle-detail-get.php', {
        id: Number(this.id), readToken: this.readToken
      }, {
        headers: {'Content-Type': 'application/json'}
      }).then(response => {console.log(response);
        this.cycle = response.data.cycle;
        this.listData = response.data.dataList || [];
        this.departments = response.data.departments || [];
        this.buildings = response.data.buildings || [];
        this.rooms = response.data.rooms || [];
        this.inventorySummary = response.data.summary || { total: 0, new: 0, changed: 0, unchanged: 0, unassigned: 0 };
        this.canReimport = response.data.can_reimport === true;
        this.selectedEquipmentIds = [];
        this.refreshReconciledLabs();
      }).catch(error => {
        console.log(error);
        this.cycle = null;
        this.listData = [];
        this.showAdminContact = ![403, 404].includes(error.response?.status);
        this.screenmsg = error.response?.data?.message || error.message;
        this.screenmsgtype = 'error';
        this.screenmsgicon = this.erroricon;
        this.canReimport = false;
      }).finally(() => {
        this.loading = false;
      });
    },
    toggleLab(labid) {
      const key = String(labid);
      this.expandedLabs = {
        ...this.expandedLabs,
        [key]: !this.isLabExpanded(key)
      };
    },
    showEquipmentDifferences(item) {
      this.selectedEquipment = item;
      this.$nextTick(() => {
        const modalElement = document.getElementById('modal-equipment-differences');
        if(modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
      });
    },
    formatInventoryValue(value) {
      if (value === null || value === undefined || value === '') return '—';
      if (typeof value === 'object') return JSON.stringify(value);
      return String(value);
    },
    getDifferenceCount(item) {
      return Object.keys(item.field_differences || {}).length;
    },
    resetFilters() {
      this.searchTextDep = '';
      this.searchTextLab = '';
      this.searchTextImportStatus = '';
    },
    isLabExpanded(labid) {
      const key = String(labid);
      if(Object.prototype.hasOwnProperty.call(this.expandedLabs, key)) return this.expandedLabs[key];
      return this.hasActiveFilters;
    },
    findEquipmentContext(itemid) {
      for(const department of this.departments) {
        for(const lab of department.labs) {
          const item = lab.equipment.find(item => Number(item.cycle_equipmentid) === Number(itemid));
          if(item) return { department, lab, item };
        }
      }
      return null;
    },
    selectEquipment(item) {
      const context = this.findEquipmentContext(item.cycle_equipmentid);
      if(!context) return;

      this.selectedRecord = item;
      this.assignmentDepartment = context.department;
      this.assignmentDestinationDepid = String(item.proposed_depid || context.department.id);
      this.assignmentEquipmentIds = [Number(item.cycle_equipmentid)];
      this.assignmentLabid = '';
      this.assignmentPiUserid = '';
      this.assignmentNotes = '';
      this.assignmentError = '';
      this.assignmentSuccess = '';
      this.getAssignmentOptions(item.proposed_labid || context.lab.labid);
    },
    formatDifferenceField(field) {
      const labels = {
        ucop_tag: 'UCOP Tag',
        oracle_asset_number: 'Oracle Asset Number',
        campus_code: 'Campus Code',
        custodial_codeid: 'Custodial Code',
        depid: 'Department',
        labid: 'Lab',
        pi_userid: 'Principal Investigator',
        asset_rep_userid: 'Asset Representative',
        manufacturer: 'Manufacturer',
        model: 'Model',
        serial_number: 'Serial Number',
        asset_description: 'Asset Description',
        buildingid: 'Building',
        roomid: 'Room',
        alt_address: 'Alternative Address',
        condition_code: 'Condition Code',
        asset_type: 'Asset Type',
        major_category: 'Major Category',
        minor_category: 'Minor Category',
        asset_status: 'Asset Status',
        disposal_code: 'Disposal Code',
        eqfund_source: 'Equipment Fund Source',
        primary_fund_number: 'Primary Fund Number',
        custodial_division: 'Custodial Division',
        title_flag: 'Title Flag',
        loan_code: 'Loan Code',
        loan_detail: 'Loan Detail',
        sponsor_info: 'Sponsor Information',
        acq_code: 'Acquisition Code',
        lawson_no: 'Lawson Asset Number',
        useful_life_years: 'Useful Life',
        date_in_service: 'Date Placed in Service',
        retirement_date: 'Retirement Date',
        last_inventory_cert_date: 'Last Inventory Certification Date',
        asset_cost: 'Asset Cost',
        current_depreciation: 'Current Period Depreciation',
        accumulated_depreciation: 'Accumulated Depreciation'
      };
      return labels[field] || field.replace(/_/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
    },
    onAssignmentLabChange() {
      const lab = this.assignmentSelectedLab;
      this.assignmentPiUserid = lab?.owner_userid ? String(lab.owner_userid) : '';
    },
    getSelectedEquipmentForLab(lab) {
      const labEquipmentIds = new Set(lab.equipment.map(item => Number(item.cycle_equipmentid)));
      return this.selectedEquipmentIds.filter(id => labEquipmentIds.has(Number(id)));
    },
    getSelectableEquipmentForLab(lab) {
      if(lab.lab_status !== 'pending' || lab.review_status !== 'pending') return [];
      return lab.equipment
        .filter(item => item.certification_status === 'pending')
        .map(item => Number(item.cycle_equipmentid));
    },
    isLabFullySelected(lab) {
      const selectableIds = this.getSelectableEquipmentForLab(lab);
      if(selectableIds.length === 0) return false;
      return selectableIds.every(id => this.selectedEquipmentIds.includes(id));
    },
    toggleLabSelection(lab, checked) {
      const ids = this.getSelectableEquipmentForLab(lab);
      if(checked) {
        this.selectedEquipmentIds = [...new Set([...this.selectedEquipmentIds, ...ids])];
      } else {
        this.selectedEquipmentIds = this.selectedEquipmentIds.filter(id => !ids.includes(id));
      }
    },
    clearLabSelection(lab) {
      const ids = new Set(lab.equipment.map(item => Number(item.cycle_equipmentid)));
      this.selectedEquipmentIds = this.selectedEquipmentIds.filter(id => !ids.has(Number(id)));
    },
    selectBulkRecords(department, lab) {
      const ids = this.getSelectedEquipmentForLab(lab);
      if(ids.length === 0) return;
      this.selectedRecord = null;
      this.assignmentDepartment = department;
      this.assignmentDestinationDepid = String(department.id);
      this.assignmentEquipmentIds = [...ids];
      this.assignmentLabid = '';
      this.assignmentPiUserid = '';
      this.assignmentNotes = '';
      this.assignmentError = '';
      this.assignmentSuccess = '';
      this.getAssignmentOptions(lab.labid);
    },
    isLabPartiallySelected(lab) {
      const ids = this.getSelectableEquipmentForLab(lab);
      if(ids.length === 0) return false;
      const selectedCount = ids.filter(id => this.selectedEquipmentIds.includes(id)).length;
      return selectedCount > 0 && selectedCount < ids.length;
    },
    onAssignmentDepartmentChange() {
      this.assignmentLabid = '';
      this.assignmentPiUserid = '';
      this.assignmentLabs = [];
      this.getAssignmentOptions();
    },
    formatNotificationDate(value, format = 'short') {
      if(!value) return '—';
      const date = new Date(value.replace(' ', 'T'));
      if(isNaN(date.getTime())) return '—';
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const year = date.getFullYear();
      const hour = date.getHours() % 12 || 12;
      const minute = String(date.getMinutes()).padStart(2, '0');
      const ampm = date.getHours() >= 12 ? 'pm' : 'am';

      if(format === 'numeric') return `${month}/${day}/${year} at ${hour}:${minute}${ampm}`;
      const monthName = date.toLocaleString('en-US', { month: 'short' });
      return `${monthName} ${day}, ${year} at ${hour}:${minute}${ampm}`;
    },
    reconciliationDisplayValue(field, value) {
      if (value === null || value === undefined || value === '') {
        return '—';
      }
      switch (field) {
        case 'buildingid':
          return this.getBuildingName(value);
        case 'roomid':
          return this.getRoomName(value);
        default:
          return value;
      }
    },
    async openNotificationModal(department, lab) {
      this.notificationLab = {
        cycle_labid: Number(lab.cycle_labid)
      };
      this.notificationPreview = null;
      this.notificationError = '';
      this.notificationSuccess = '';
      this.notificationLoading = true;

      const element = document.getElementById('modal-lab-notification');
      bootstrap.Modal.getOrCreateInstance(element).show();

      try {
        const response = await axios.post(
          this.baseurl + '/inventory-cycle-notification-preview.php',
          {
            cycleid: Number(this.id),
            cycle_labid: Number(lab.cycle_labid)
          }
        );
        this.notificationPreview = response.data;
      } catch(error) {
        this.notificationError = error.response?.data?.message || error.message;
      } finally {
        this.notificationLoading = false;
      }
    },
    async sendLabNotification() {
      if(!this.notificationPreview?.can_send || !this.notificationLab || this.notificationSending) return;

      this.notificationSending = true;
      this.notificationError = '';
      this.notificationSuccess = '';

      try {
        const response = await axios.post(
          this.baseurl + '/inventory-cycle-notification-send.php',
          {
            cycleid: Number(this.id),
            cycle_labid: this.notificationLab.cycle_labid
          }
        );
        if(response.data.sent_count > 0) {
          this.notificationSuccess = response.data.message;
          await this.getCycleDetails();
          this.screenmsg = this.notificationSuccess;
          this.screenmsgtype = 'success';
          this.screenmsgicon = this.successicon;
        } else {
          this.notificationError = response.data.message || 'No emails were accepted for delivery.';
        }
      } catch(error) {
        this.notificationError = error.response?.data?.message || error.message;
      } finally {
        this.notificationSending = false;
      }
    },
    async getAssignmentOptions(currentLabid = null) {
      if(!this.assignmentDepartment || !this.assignmentDestinationDepid) return;
      this.assignmentLoading = true;
      this.assignmentLabs = [];
      this.assignmentError = '';
      try {
        const response = await axios.post(this.baseurl + '/inventory-cycle-assignment-options-get.php', {
          cycleid: Number(this.id),
          source_depid: Number(this.assignmentDepartment.id),
          depid: Number(this.assignmentDestinationDepid),
          readToken: this.readToken
        });
        this.assignmentDepartments = response.data.departments || [];
        this.assignmentLabs = response.data.labs || [];
        if(currentLabid) {
          const currentLab = this.assignmentLabs.find(lab => Number(lab.labid) === Number(currentLabid));
          if(currentLab) {
            this.assignmentLabid = String(currentLab.labid);
            const proposedPi = this.selectedRecord?.proposed_pi_userid;
            const proposedPerson = currentLab.responsible_people.find(person => Number(person.userid) === Number(proposedPi));
            this.assignmentPiUserid = proposedPerson ? String(proposedPerson.userid) : String(currentLab.owner_userid || '');
          }
        }
      } catch(error) {
        this.assignmentError = error.response?.data?.message || error.message;
      } finally {
        this.assignmentLoading = false;
      }
    },
    async saveEquipmentAssignment() {
      if(!this.canSaveAssignment) return;
      this.assignmentSaving = true;
      this.assignmentError = '';
      this.assignmentSuccess = '';

      try {
        const response = await axios.post(this.baseurl + '/inventory-cycle-equipment-assign.php', {
          cycleid: Number(this.id),
          equipmentids: this.assignmentEquipmentIds,
          destination_depid: Number(this.assignmentDestinationDepid),
          labid: Number(this.assignmentLabid),
          proposed_pi_userid: Number(this.assignmentPiUserid),
          notes: this.assignmentNotes
        });

        this.assignmentSuccess = response.data.message || 'Equipment assignment updated successfully.';
        this.selectedEquipmentIds = [];
        this.assignmentEquipmentIds = [];
        this.resetFilters();
        await this.getCycleDetails();
        this.screenmsg = this.assignmentSuccess;
        this.screenmsgtype = 'success';
        this.screenmsgicon = this.successicon;
      } catch(error) {
        this.assignmentError = error.response?.data?.message || error.message;
      } finally {
        this.assignmentSaving = false;
      }
    },
    async importInv(e) {
      e.preventDefault();
      const fileInput = document.getElementById('importInvFile');
      const file = fileInput?.files[0];
      if (!file || !this.cycle) return;
      if(this.inventorySummary.total > 0){
        const confirmed = window.confirm('Re-importing will replace the current inventory list, equipment assignments, and comparison snapshots for this cycle. This cannot be undone. Do you want to continue?');
        if(!confirmed) return;
      }
      this.loading = true;
      this.importingInv = true;
      this.importProgress = 0;
      this.importStage = 'Uploading CSV';
      this.importReport = null;
      this.screenmsg = '';
      const job = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
      const form = new FormData();
      form.append('file', file);
      form.append('job', job);
      form.append('cycleid', this.cycle.id);
      const poll = setInterval(async () => {
        try {
          const result = await axios.get(this.baseurl + '/inventory-cycle-import-progress.php', {
            params: { job },
            headers: { 'Cache-Control': 'no-cache' }
          });
          this.importProgress = result.data.percent || 0;
          this.importStage = result.data.stage || 'Importing';
        } catch (err) {
          console.warn('Inventory import progress poll failed', err);
        }
      }, 700);
      try {
        const response = await axios.post(this.baseurl + '/inventory-cycle-import-confirm.php', form);
        this.importProgress = 100;
        this.importStage = 'Completed';
        this.importReport = response.data.report || null;
        await this.getCycleDetails();
        this.screenmsg = response.data.message || 'Inventory imported successfully.';
        this.screenmsgtype = 'success';
        this.screenmsgicon = this.successicon;
        fileInput.value = '';
      } catch (error) {
        this.showAdminContact = error.response?.status !== 409;
        this.screenmsg = error.response?.data?.message || error.message;
        this.screenmsgtype = 'error';
        this.screenmsgicon = this.erroricon;
        this.code = error.response?.status;
        this.importStage = 'Failed';
      } finally {
        clearInterval(poll);
        this.importingInv = false;
        this.loading = false;
        bootstrap.Modal.getInstance(document.getElementById('modal-import-inv'))?.hide();
      }
    }
  },
  computed: {
    reconciliationCategorized() {
      const previews = new Map(this.reconciliationItems.map(item => [Number(item.cycle_equipmentid), item]));
      const changed = [], unchanged = [];
      for (const item of this.adminReviewItems) {
        const preview = previews.get(Number(item.cycle_equipmentid));
        const proposed = item.proposed_values || {};
        const disposition = proposed.disposition || preview?.disposition || 'none';
        const manual = disposition !== 'none' || item.verification_status === 'unable_to_locate' || item.admin_status === 'rejected' || preview?.classification === 'manual_review';
        const allowed = ['asset_description','serial_number','model','condition_code','buildingid','roomid','pi_userid'];
        const submittedFields = allowed.filter(field => Object.prototype.hasOwnProperty.call(proposed, field));
        const changes = preview?.changes || {};
        const hasCorrection = submittedFields.length > 0;
        const record = {...item, reconciliationChanges: changes, reconciliationDisposition: disposition, reconciliationStatus: item.verification_status, reconciliationCategory: manual ? 'manual_review' : preview?.classification === 'already_applied' ? 'already_applied' : preview?.classification === 'existing_reconciliation' ? 'already_applied' : 'ready_for_reconciliation'};
        (manual || hasCorrection || Object.keys(changes).length ? changed : unchanged).push(record);
      }
      return {changed, unchanged};
    },
    reconciliationReadyCount() {
      return this.reconciliationItems.filter(item => item.classification === 'ready_for_reconciliation').length;
    },
    reconciliationChanged() { return this.reconciliationCategorized.changed; },
    reconciliationUnchanged() { return this.reconciliationCategorized.unchanged; },
    filteredAdminReviewItems() {
      const search = this.adminReviewSearch.trim().toLowerCase();
      return this.adminReviewItems.filter(item => {
        const matches = !search || [item.ucop_tag, item.asset_description, item.serial_number].some(value => String(value || '').toLowerCase().includes(search));
        return matches && (this.adminReviewFilter === 'all' || (this.adminReviewFilter === 'attention' && (item.verification_status !== 'verified' || Object.keys(item.proposed_values || {}).length > 0)) || (this.adminReviewFilter === 'pending' && item.admin_status === 'pending'));
      });
    },
    availableLabs() {
      const labs = [];
      const seen = new Set();
      this.departments.filter(department => !this.searchTextDep || String(department.id) === this.searchTextDep).forEach(department => {
        department.labs.forEach(lab => {
          const key = String(lab.cycle_labid);
          if(!seen.has(key)){
            seen.add(key);
            labs.push({
              key: key,
              name: lab.is_unassigned ? 'Unassigned Equipment (' + department.department + ')' : lab.lab_name,
              department: department.department
            });
          }
        });
      });
      return labs.sort((a, b) => a.name.localeCompare(b.name));
    },
    filteredDepartments() {
      return this.departments.filter(department => {
        return !this.searchTextDep || String(department.id) === this.searchTextDep;
      }).map(department => {
        const labs = department.labs.filter(lab => {
          return !this.searchTextLab || String(lab.cycle_labid) === this.searchTextLab;
        }).map(lab => {
          const equipment = lab.equipment.filter(item => {
            if(!this.searchTextImportStatus) return true;
            if(this.searchTextImportStatus === 'new') return item.import_action === 'new';
            if(this.searchTextImportStatus === 'changed') return item.import_action !== 'new' && item.has_differences;
            if(this.searchTextImportStatus === 'unchanged') return item.import_action !== 'new' && !item.has_differences;
            return true;
          });
          return {
            ...lab,
            equipment: equipment,
            equipment_count: equipment.length
          };
        }).filter(lab => lab.equipment_count > 0);
        return {
          ...department,
          labs: labs,
          equipment_count: labs.reduce((total, lab) => total + lab.equipment_count, 0)
        };
      }).filter(department => department.equipment_count > 0);
    },
    hasActiveFilters() {
      return this.searchTextDep !== '' || this.searchTextLab !== '' || this.searchTextImportStatus !== '';
    },
    filteredEquipmentCount() {
      return this.filteredDepartments.reduce((total, department) => total + department.equipment_count, 0);
    },
    assignmentResponsiblePeople() {
      const lab = this.assignmentLabs.find(lab => Number(lab.labid) === Number(this.assignmentLabid));
      return lab?.responsible_people || [];
    },
    assignmentSelectedLab() {
      return this.assignmentLabs.find(lab => Number(lab.labid) === Number(this.assignmentLabid)) || null;
    },
    assignmentEquipmentCount() {
      return this.assignmentEquipmentIds.length;
    },
    canSaveAssignment() {
      return !this.assignmentSaving && !this.assignmentLoading && this.assignmentEquipmentIds.length > 0 && Number(this.assignmentDestinationDepid) > 0 && Number(this.assignmentLabid) > 0 && Number(this.assignmentPiUserid) > 0;
    },
    selectedEquipmentCount() {
      return this.selectedEquipmentIds.length;
    }
  }
};
</script>

<style scoped>



</style>
