import ApiService from './api'

const HOLIDAYS_ENDPOINT = '/holidays'

class HolidayService {
  getAllHolidays() {
    return ApiService.get(HOLIDAYS_ENDPOINT)
  }

  addHoliday(holidayData) {
    return ApiService.post(HOLIDAYS_ENDPOINT, holidayData)
  }

  updateHoliday(id, holidayData) {
    return ApiService.put(`${HOLIDAYS_ENDPOINT}/${id}`, holidayData)
  }

  deleteHoliday(id) {
    return ApiService.delete(`${HOLIDAYS_ENDPOINT}/${id}`)
  }
}

export default new HolidayService()
